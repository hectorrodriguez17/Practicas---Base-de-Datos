
const express = require('express');
const pool = require('./conexion');

const app = express();

app.use(express.json());

app.get('/api/hola', (req, res) => {
    res.send('Hola, mi API funciona correctamente');
});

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

app.post('/api/solicitudes/completa', async (req, res) => {

    let client;

    try {

        client = await pool.connect();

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

        await client.query('BEGIN');

        // 1. Registrar solicitud
        const resultadoSolicitud = await client.query(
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
        await client.query(
            `INSERT INTO solicitud_seguro (
                solicitud_id,
                seguro_id,
                subtotal
            )
            VALUES ($1,$2,$3)`,
            [idSolicitud, seguro_id, subtotal]
        );

        // 3. Registrar pago
        const resultadoPago = await client.query(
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

        await client.query('COMMIT');

        res.status(201).json({
            mensaje: 'Registro completo exitoso',
            solicitud_id: idSolicitud,
            pago_id: idPago
        });

    } catch (error) {

        if (client) {
            await client.query('ROLLBACK').catch(() => {});
        }

        console.error(error);

        res.status(500).json({
            mensaje: 'Error al registrar la solicitud',
            error: error.message
        });

    } finally {

        if (client) {
            client.release();
        }

    }

});

// Iniciar servidor
app.listen(3000, () => {
    console.log('API ejecutandose en el puerto 3000');
});
