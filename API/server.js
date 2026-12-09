const express = require('express');
const pool = require('./conexion');

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/api/probar-conexion', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                current_database() AS base,
                current_schema() AS esquema,
                to_regclass('public.solicitud_seq') AS solicitud,
                to_regclass('public.pago_seq') AS pago
        `);

        res.json(resultado.rows[0]);

    } catch (error) {
        res.status(500).json({ error: error.message });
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

        // Verificar que el vehículo esté disponible
const vehiculo = await cliente.query(
    `SELECT estado
     FROM carro
     WHERE placa = $1
     FOR UPDATE`,
    [placa]
);

if (vehiculo.rowCount === 0) {
    throw new Error('Vehículo no encontrado');
}

if (vehiculo.rows[0].estado !== 'disponible') {
    throw new Error('El vehículo no está disponible');
}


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
                NEXTVAL('public.solicitud_seq'),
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
                NEXTVAL('public.pago_seq'),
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

       

        const resultadoCarro = await cliente.query(
    `UPDATE carro
     SET estado = 'alquilado'
     WHERE placa = $1
     RETURNING placa, estado`,
    [placa]
);

console.log('Placa recibida:', placa);
console.log('Vehículo actualizado:', resultadoCarro.rows);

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

app.get('/api/solicitudes', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                s.solicitud_id,
                s.tiempo_alquiler,
                s.precio_total,
                s.estado,
                s.fecha_solicitud,
                s.fecha_inicio,
                s.fecha_fin,
                s.cliente_dni,
                s.placa,
                s.vendedor_dni,

                se.seguro_id,
                se.nombre AS nombre_seguro,
                ss.subtotal,

                p.pago_id,
                p.monto,
                p.metodo_pago,
                p.estado AS estado_pago,
                p.fecha_pago

            FROM solicitud s

            LEFT JOIN solicitud_seguro ss
                ON s.solicitud_id = ss.solicitud_id

            LEFT JOIN seguro se
                ON ss.seguro_id = se.seguro_id

            LEFT JOIN pago p
                ON s.solicitud_id = p.solicitud_id

            ORDER BY s.solicitud_id
        `);

        res.json(resultado.rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            mensaje: 'Error al listar solicitudes',
            error: error.message
        });
    }
});


app.put('/api/solicitudes/:id', async (req, res) => {

    const { id } = req.params;
    const { estado, precio_total } = req.body;

    try {

        const resultado = await pool.query(`
            UPDATE solicitud
            SET estado = $1,
                precio_total = $2
            WHERE solicitud_id = $3
            RETURNING *
        `, [estado, precio_total, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({
                mensaje: 'Solicitud no encontrada'
            });
        }

        res.json({
            mensaje: 'Solicitud actualizada correctamente',
            solicitud: resultado.rows[0]
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al actualizar solicitud',
            error: error.message
        });

    }

});

app.delete('/api/solicitudes/:id', async (req, res) => {

    const { id } = req.params;
    let cliente;

    try {

        cliente = await pool.connect();

        await cliente.query('BEGIN');

        // 1. Eliminar seguro relacionado
        await cliente.query(
            `DELETE FROM solicitud_seguro
             WHERE solicitud_id = $1`,
            [id]
        );

        // 2. Eliminar pago relacionado
        await cliente.query(
            `DELETE FROM pago
             WHERE solicitud_id = $1`,
            [id]
        );

        // 3. Eliminar solicitud
        const resultado = await cliente.query(
            `DELETE FROM solicitud
             WHERE solicitud_id = $1
             RETURNING *`,
            [id]
        );

        if (resultado.rowCount === 0) {

            await cliente.query('ROLLBACK');

            return res.status(404).json({
                mensaje: 'Solicitud no encontrada'
            });

        }

        await cliente.query('COMMIT');

        res.json({
            mensaje: 'Solicitud y registros relacionados eliminados correctamente'
        });

    } catch (error) {

        if (cliente) {
            await cliente.query('ROLLBACK').catch(() => {});
        }

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al eliminar solicitud',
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
