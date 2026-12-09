const express = require('express');
const swaggerUi = require('swagger-ui-express');
const pool = require('./conexion');

const app = express();
app.use(express.json());

// ============================================================================
// DOCUMENTACIÓN INTERACTIVA SWAGGER UI (http://localhost:3000/docs)
// ============================================================================
const swaggerDocument = {
    openapi: '3.0.0',
    info: {
        title: 'API Concesionaria - Proyecto Final BD',
        version: '1.0.0',
        description: 'API REST conectada a PostgreSQL (Modelo Relacional + Transacciones ACID + NoSQL JSONB)'
    },
    servers: [{ url: 'http://localhost:3000' }],
    paths: {
        '/api/solicitudes': {
            get: {
                summary: 'Listar todas las solicitudes (JOIN relacional)',
                responses: { 200: { description: 'Lista de solicitudes' } }
            }
        },
        '/api/solicitudes/doc': {
            get: {
                summary: 'Consultar expedientes NoSQL (JSONB con índice GIN)',
                parameters: [
                    { name: 'sucursal', in: 'query', schema: { type: 'string' }, example: 'Sede Cercado' },
                    { name: 'categoria', in: 'query', schema: { type: 'string' }, example: 'Sedan' }
                ],
                responses: { 200: { description: 'Documentos JSONB encontrados' } }
            }
        },
        '/api/solicitudes/completa': {
            post: {
                summary: 'Registrar solicitud + seguro + pago (Transacción ACID)',
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                example: {
                                    tiempo_alquiler: 3,
                                    precio_total: 435.00,
                                    estado: 'aprobada',
                                    fecha_solicitud: '2025-08-01',
                                    fecha_inicio: '2025-08-02',
                                    fecha_fin: '2025-08-05',
                                    cliente_dni: '59945620',
                                    placa: 'ABC123',
                                    vendedor_dni: '87654321',
                                    seguro_id: 1,
                                    subtotal: 75.00,
                                    monto: 435.00,
                                    metodo_pago: 'tarjeta',
                                    fecha_pago: '2025-08-01'
                                }
                            }
                        }
                    }
                },
                responses: {
                    201: { description: 'Registro completo exitoso' },
                    500: { description: 'Error - ROLLBACK ejecutado' }
                }
            }
        },
        '/api/solicitudes/{id}': {
            put: {
                summary: 'Actualizar estado y precio total de una solicitud',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' }, example: 6 }],
                requestBody: {
                    required: true,
                    content: {
                        'application/json': {
                            schema: {
                                type: 'object',
                                example: { estado: 'completada', precio_total: 450.00 }
                            }
                        }
                    }
                },
                responses: { 200: { description: 'Solicitud actualizada' } }
            },
            delete: {
                summary: 'Eliminar solicitud y sus registros relacionados (Transacción)',
                parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' }, example: 6 }],
                responses: { 200: { description: 'Solicitud eliminada' } }
            }
        },
        '/api/reportes/vendedores': {
            get: {
                summary: 'Reporte de desempeño de vendedores (JOIN 3 tablas + GROUP BY + HAVING)',
                responses: { 200: { description: 'Ranking de vendedores' } }
            }
        },
        '/api/reportes/vendedores/csv': {
            get: {
                summary: 'Descargar reporte de vendedores en formato CSV',
                responses: { 200: { description: 'Archivo CSV descargable' } }
            }
        }
    }
};

app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

// ============================================================================
// ENDPOINT 1 (GET): Listar solicitudes
// ============================================================================
app.get('/api/solicitudes', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT 
                s.solicitud_id,
                s.estado,
                s.tiempo_alquiler,
                s.precio_total,
                s.fecha_inicio,
                s.fecha_fin,
                c.nombre || ' ' || c.apellido AS cliente,
                ca.placa,
                ca.marca || ' ' || ca.modelo AS vehiculo,
                v.nombre || ' ' || v.apellido AS vendedor
            FROM solicitud s
            INNER JOIN cliente c ON s.cliente_dni = c.dni
            INNER JOIN carro ca ON s.placa = ca.placa
            INNER JOIN vendedor v ON s.vendedor_dni = v.dni
            ORDER BY s.solicitud_id ASC
        `);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al obtener solicitudes', error: error.message });
    }
});

// ============================================================================
// ENDPOINT 2 (GET NoSQL - JSONB): Consultar expedientes embebidos
// ============================================================================
app.get('/api/solicitudes/doc', async (req, res) => {
    const { sucursal, categoria } = req.query;

    try {
        if (sucursal || categoria) {
            const filtroCarro = {};
            if (sucursal) filtroCarro.sucursal = { nombre: sucursal };
            if (categoria) filtroCarro.categoria = { nombre: categoria };

            const resultado = await pool.query(
                `SELECT solicitud_id, datos_solicitud
                 FROM solicitud_doc
                 WHERE datos_solicitud @> $1::jsonb
                 ORDER BY solicitud_id ASC`,
                [JSON.stringify({ carro: filtroCarro })]
            );
            return res.json(resultado.rows);
        }

        const resultado = await pool.query(
            `SELECT solicitud_id, datos_solicitud
             FROM solicitud_doc
             ORDER BY solicitud_id ASC`
        );
        res.json(resultado.rows);

    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al consultar documentos JSONB', error: error.message });
    }
});

// ============================================================================
// ENDPOINT 3 (POST Transaccional ACID): Registrar solicitud + seguro + pago
// ============================================================================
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

        const resultadoSolicitud = await cliente.query(
            `INSERT INTO solicitud (
                solicitud_id, tiempo_alquiler, precio_total, estado,
                fecha_solicitud, fecha_inicio, fecha_fin,
                cliente_dni, placa, vendedor_dni
            )
            VALUES (NEXTVAL('solicitud_seq'), $1,$2,$3,$4,$5,$6,$7,$8,$9)
            RETURNING solicitud_id`,
            [tiempo_alquiler, precio_total, estado, fecha_solicitud, fecha_inicio, fecha_fin, cliente_dni, placa, vendedor_dni]
        );

        const idSolicitud = resultadoSolicitud.rows[0].solicitud_id;

        await cliente.query(
            `INSERT INTO solicitud_seguro (solicitud_id, seguro_id, subtotal)
             VALUES ($1,$2,$3)`,
            [idSolicitud, seguro_id, subtotal]
        );

        const resultadoPago = await cliente.query(
            `INSERT INTO pago (pago_id, solicitud_id, monto, metodo_pago, estado, fecha_pago)
             VALUES (NEXTVAL('pago_seq'), $1,$2,$3,$4,$5)
             RETURNING pago_id`,
            [idSolicitud, monto, metodo_pago, 'confirmado', fecha_pago]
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

// ============================================================================
// ENDPOINT 4 (PUT): Actualizar estado y precio_total
// ============================================================================
app.put('/api/solicitudes/:id', async (req, res) => {
    const { id } = req.params;
    const { estado, precio_total } = req.body;

    try {
        const resultado = await pool.query(`
            UPDATE solicitud
            SET estado = $1, precio_total = $2
            WHERE solicitud_id = $3
            RETURNING *
        `, [estado, precio_total, id]);

        if (resultado.rowCount === 0) {
            return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
        }

        res.json({
            mensaje: 'Solicitud actualizada correctamente',
            solicitud: resultado.rows[0]
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al actualizar solicitud', error: error.message });
    }
});

// ============================================================================
// ENDPOINT 5 (DELETE Transaccional): Eliminar solicitud y dependencias
// ============================================================================
app.delete('/api/solicitudes/:id', async (req, res) => {
    const { id } = req.params;
    let cliente;

    try {
        cliente = await pool.connect();
        await cliente.query('BEGIN');

        await cliente.query(
            `DELETE FROM incidente
             WHERE registro_id IN (SELECT registro_id FROM registro WHERE solicitud_id = $1)`,
            [id]
        );
        await cliente.query(`DELETE FROM registro WHERE solicitud_id = $1`, [id]);
        await cliente.query(`DELETE FROM solicitud_seguro WHERE solicitud_id = $1`, [id]);
        await cliente.query(`DELETE FROM pago WHERE solicitud_id = $1`, [id]);

        const resultado = await cliente.query(
            `DELETE FROM solicitud WHERE solicitud_id = $1 RETURNING *`,
            [id]
        );

        if (resultado.rowCount === 0) {
            await cliente.query('ROLLBACK');
            return res.status(404).json({ mensaje: 'Solicitud no encontrada' });
        }

        await cliente.query('COMMIT');
        res.json({ mensaje: 'Solicitud y registros relacionados eliminados correctamente' });

    } catch (error) {
        if (cliente) {
            await cliente.query('ROLLBACK').catch(() => {});
        }
        console.error(error);
        res.status(500).json({ mensaje: 'Error al eliminar solicitud', error: error.message });
    } finally {
        if (cliente) {
            cliente.release();
        }
    }
});

// ============================================================================
// ENDPOINT 6 (GET Reporte): Desempeño de vendedores (JOIN de 3 tablas + GROUP BY + HAVING)
// ============================================================================
app.get('/api/reportes/vendedores', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                v.dni, v.nombre, v.apellido,
                COUNT(s.solicitud_id) AS cantidad_solicitudes,
                SUM(p.monto) AS total_generado
            FROM vendedor v
            INNER JOIN solicitud s ON v.dni = s.vendedor_dni
            INNER JOIN pago p ON s.solicitud_id = p.solicitud_id
            GROUP BY v.dni, v.nombre, v.apellido
            HAVING COUNT(s.solicitud_id) > 1
            ORDER BY total_generado DESC
        `);
        res.json(resultado.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al generar el reporte' });
    }
});

// ============================================================================
// ENDPOINT 7 (GET CSV): Exportar reporte a CSV (JOIN de 3 tablas + GROUP BY + HAVING)
// ============================================================================
app.get('/api/reportes/vendedores/csv', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                v.dni, v.nombre, v.apellido,
                COUNT(s.solicitud_id) AS cantidad_solicitudes,
                SUM(p.monto) AS total_generado
            FROM vendedor v
            INNER JOIN solicitud s ON v.dni = s.vendedor_dni
            INNER JOIN pago p ON s.solicitud_id = p.solicitud_id
            GROUP BY v.dni, v.nombre, v.apellido
            HAVING COUNT(s.solicitud_id) > 1
            ORDER BY total_generado DESC
        `);

        let csv = 'DNI,Nombre,Apellido,Cantidad de solicitudes,Total generado\n';

        resultado.rows.forEach(fila => {
            const escapar = (valor) => {
                if (valor === null || valor === undefined) return '';
                if (typeof valor === 'number') return valor;
                let texto = String(valor);
                if (/^[=+\-@]/.test(texto)) texto = "'" + texto;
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
        res.setHeader('Content-Disposition', 'attachment; filename="reporte_vendedores.csv"');
        res.send('\uFEFF' + csv);

    } catch (error) {
        console.error(error);
        res.status(500).json({ mensaje: 'Error al generar el reporte CSV' });
    }
});

app.listen(3000, () => {
    console.log('API ejecutandose en http://localhost:3000/docs');
});
