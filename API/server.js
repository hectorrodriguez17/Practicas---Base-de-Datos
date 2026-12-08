const express = require('express');
const pool = require('./conexion');

const app = express();

app.use(express.json());


// Endpoint 1: comprobar que funciona la API
app.get('/api', (req, res) => {
    res.json({
        mensaje: 'Mi API funciona correctamente'
    });
});

app.get('/api/hola', (req, res) => {
    res.send('La nueva ruta funciona');
});


// Endpoint 2: comprobar conexion con PostgreSQL
app.get('/api/prueba-db', async (req, res) => {
    try {
        const resultado = await pool.query('SELECT NOW()');

        res.json({
            mensaje: 'Conexion con PostgreSQL exitosa',
            fecha: resultado.rows[0].now
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error de conexion con PostgreSQL'
        });
    }
});


// Endpoint 3: registrar solicitud, seguro y pago
app.post('/api/solicitudes/completa', async (req, res) => {

    let cliente;

    try {

        cliente = await pool.connect();

        const {
            tiempo_alquiler,
            precio_total,
            estado,
            fecha_solicitud,
            fecha_inicio,
            fecha_fin,
            cliente_dni,
            placa,
            vendedor_dni,
            seguro_id,
            subtotal,
            monto,
            metodo_pago,
            fecha_pago
        } = req.body;

        await cliente.query('BEGIN');

        // 1. Registrar solicitud
        const resultadoSolicitud = await cliente.query(
            `INSERT INTO solicitud (
                solicitud_id,
                tiempo_alquiler,
                precio_total,
                estado,
                fecha_solicitud,
                fecha_inicio,
                fecha_fin,
                cliente_dni,
                placa,
                vendedor_dni
            )
            VALUES (
                NEXTVAL('solicitud_seq'),
                $1,$2,$3,$4,$5,$6,$7,$8,$9
            )
            RETURNING solicitud_id`,
            [
                tiempo_alquiler,
                precio_total,
                estado,
                fecha_solicitud,
                fecha_inicio,
                fecha_fin,
                cliente_dni,
                placa,
                vendedor_dni
            ]
        );

        const idSolicitud = resultadoSolicitud.rows[0].solicitud_id;

        // 2. Registrar seguro
        await cliente.query(
            `INSERT INTO solicitud_seguro (
                solicitud_id,
                seguro_id,
                subtotal
            )
            VALUES ($1,$2,$3)`,
            [idSolicitud, seguro_id, subtotal]
        );

        // 3. Registrar pago
        const resultadoPago = await cliente.query(
            `INSERT INTO pago (
                pago_id,
                solicitud_id,
                monto,
                metodo_pago,
                estado,
                fecha_pago
            )
            VALUES (
                NEXTVAL('pago_seq'),
                $1,$2,$3,$4,$5
            )
            RETURNING pago_id`,
            [
                idSolicitud,
                monto,
                metodo_pago,
                'Pagado',
                fecha_pago
            ]
        );

        const idPago = resultadoPago.rows[0].pago_id;

        await cliente.query('COMMIT');

        res.status(201).json({
            mensaje: 'Registro completo exitoso',
            solicitud_id: idSolicitud,
            pago_id: idPago
        });

    } catch (error) {

        if (cliente) {
            await cliente.query('ROLLBACK').catch(() => {});
        }

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al registrar la solicitud',
            error: error.message
        });

    } finally {

        if (cliente) {
            cliente.release();
        }

    }

});


// Endpoint 4: reporte de vendedores
app.get('/api/reportes/vendedores', async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                v.dni,
                v.nombre,
                v.apellido,
                COUNT(s.solicitud_id) AS cantidad_solicitudes,
                SUM(s.precio_total) AS total_generado
            FROM vendedor v
            INNER JOIN solicitud s
                ON v.dni = s.vendedor_dni
            GROUP BY v.dni, v.nombre, v.apellido
            HAVING COUNT(s.solicitud_id) > 1
            ORDER BY total_generado DESC
        `);

        res.json(resultado.rows);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al generar el reporte'
        });

    }

});


// Endpoint 5: exportar reporte de vendedores a CSV
app.get('/api/reportes/vendedores/csv', async (req, res) => {

    try {

        const resultado = await pool.query(`
            SELECT
                v.dni,
                v.nombre,
                v.apellido,
                COUNT(s.solicitud_id) AS cantidad_solicitudes,
                SUM(s.precio_total) AS total_generado
            FROM vendedor v
            INNER JOIN solicitud s
                ON v.dni = s.vendedor_dni
            GROUP BY v.dni, v.nombre, v.apellido
            HAVING COUNT(s.solicitud_id) > 1
            ORDER BY total_generado DESC
        `);

        let csv = 'DNI,Nombre,Apellido,Cantidad de solicitudes,Total generado\n';

        resultado.rows.forEach(fila => {

            const escapar = (valor) => {
                if (valor === null || valor === undefined) {
                    return '';
                }

                if (typeof valor === 'number') {
                    return valor;
                }

                let texto = String(valor);

                if (/^[=+\-@]/.test(texto)) {
                    texto = "'" + texto;
                }

                return '"' + texto.replace(/"/g, '""') + '"';
            };

            csv += [
                escapar(fila.dni),
                escapar(fila.nombre),
                escapar(fila.apellido),
                escapar(Number(fila.cantidad_solicitudes)),
                escapar(Number(fila.total_generado))
            ].join(',') + '\n';

        });

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');

        res.setHeader(
            'Content-Disposition',
            'attachment; filename="reporte_vendedores.csv"'
        );

        res.send('\uFEFF' + csv);

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al generar el reporte CSV'
        });

    }

});


// Iniciar servidor
app.listen(3000, () => {
    console.log('API ejecutandose en el puerto 3000');
});
