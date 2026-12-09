CREATE INDEX idx_solicitud_vendedor
ON solicitud(vendedor_dni);

-- Para comprobar el indice
EXPLAIN ANALYZE
SELECT
    s.solicitud_id,
    s.precio_total,
    s.estado,
    v.nombre,
    v.apellido
FROM solicitud s
INNER JOIN vendedor v
    ON s.vendedor_dni = v.dni
WHERE s.vendedor_dni = '87654321';
