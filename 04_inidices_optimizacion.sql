INSERT INTO solicitud(
  solicitud_id, tiempo_alquiler, precio_total, estado, fecha_solicitud,
  fecha_inicio, fecha_fin, cliente_dni, placa, vendedor_dni
)

SELECT
  gs, (gs%7)+1, 150.00+(gs%500),
  CASE WHEN gs%3=0 THEN 'completada'
       WHEN gs%3=1 THEN 'aprobada'
       ELSE 'pendiente' END, 
  DATE '2025-01-01' + (gs%300),
  DATE '2025-01-02' + (gs%300),
  DATE '2025-01-05' + (gs%300),
  (ARRAY['59945620','69645328','49975626','74145223','90441524'])[1+(gs%5)],
  (ARRAY['ABC123','DEF456','GHI789','JKL321','MNO654'])[1+(gs%5)],
  (ARRAY['87654321','76543218','65432187','54321876','43218765'])[1+(gs%5)]
FROM generate_series(10, 50000) AS gs;

ANALYSE solicitud;
ANALYSE pago;
ANALYSE vendedor;

EXPLAIN ANALYSE
SELECT s.solicitud_id, s.fecha_inicio, s.precio_total, s.estado
FROM solicitud s
WHERE s.vendedor_dni = '87654321'
  AND s.estado = 'aprobada';

EXPLAIN ANALYZE
SELECT s.solicitud_id, s.fecha_inicio, s.precio_total, s.estado
FROM solicitud s
INNER JOIN cliente c ON s.cliente_dni = c.dni
INNER JOIN carro ca ON s.placa = ca.placa
LEFT JOIN pago p ON  p.solicitud_id = s.solicitud_id
WHERE s.cliente_dni = '59945620';

EXPLAIN ANALYZE 
SELECT solicitud_id, datos_solicitud ->> 'codigo_solicitud'
FROM solicitud_doc
WHERE datos_solicitud @> '{"carro": {"categoria":{"nombre": "Sedan"}}}'::jsonb;

CREATE INDEX idx_solicitud_vendedor_estado
ON solicitud (vendedor_dni, estado);

CREATE INDEX idx_solicitud_cliente_dni
ON solicitud (cliente_dni);

CREATE INDEX idx_solicitud_placa
ON solicitud (placa);

CREATE INDEX idx_pago_solicitud_id
ON pago(solicitud_id);

CREATE INDEX idx_solicitud_doc_gin
ON solicitud_doc USING GIN (datos_solicitud);

ANALYSE solicitud;
ANALYSE pago;
ANALYSE solicitud_doc;

EXPLAIN ANALYZE 
SELECT s.solicitud_id, s.fecha_inicio, s.precio_total, s.estado
FROM solicitud s
WHERE s.vendedor_dni = '87654321'
  AND s.estado = 'aprobada';

EXPLAIN ANALYZE
SELECT s.solicitud_id, c.nombre, ca.marca, p.monto
FROM solicitud s
INNER JOIN cliente c ON s.cliente_dni = c.dni
INNER JOIN carro ca ON s.placa = ca.placa
LEFT JOIN pago p ON p.solicitud_id = s.solicitud_id
WHERE s.cliente_dni = '59945620';

EXPLAIN ANALYZE 
SELECT solicitud_id, datos_solicitud ->> 'codigo_solicitud'
FROM solicitud_doc
WHERE datos_solicitud @> '{"carro":{"categoria":{"nombre": "Sedan"}}}' ::jsonb; 
