-- 1. Consulta relacional equivalente (6 tablas unidas con JOIN)
SELECT
    s.solicitud_id,
    s.estado AS estado_solicitud,
    s.fecha_inicio,
    s.fecha_fin,
    s.precio_total,
    c.dni AS cliente_dni,
    c.nombre AS cliente_nombre,
    c.apellido AS cliente_apellido,
    ca.placa,
    ca.marca,
    ca.modelo,
    v.nombre AS vendedor_nombre,
    p.metodo_pago,
    p.estado AS estado_pago
FROM solicitud s
INNER JOIN cliente c   ON s.cliente_dni  = c.dni
INNER JOIN carro ca    ON s.placa        = ca.placa
INNER JOIN vendedor v  ON s.vendedor_dni = v.dni
LEFT JOIN pago p       ON p.solicitud_id = s.solicitud_id;

-- 2. Diseño NoSQL (Tabla documental con columna JSONB)
CREATE TABLE solicitud_doc (
    solicitud_id INT PRIMARY KEY,
    datos_solicitud JSONB NOT NULL
);

CREATE INDEX idx_solicitud_doc_datos
ON solicitud_doc USING GIN (datos_solicitud);

-- 3. Inserción de expedientes embebidos en formato JSONB
INSERT INTO solicitud_doc (solicitud_id, datos_solicitud)
VALUES
(1, '{
  "codigo_solicitud": "SOL-2026-001",
  "tiempo_alquiler": 3,
  "precio_total": 350.00,
  "estado": "aprobada",
  "fechas": {
    "solicitud": "2025-03-05",
    "inicio": "2025-03-07",
    "fin": "2025-03-10"
  },
  "cliente": {
    "dni": "59945620",
    "nombre": "Tulio",
    "apellido": "Perez",
    "telefono": "938294067",
    "licencia": "LIC001"
  },
  "carro": {
    "placa": "ABC123",
    "marca": "Toyota",
    "modelo": "Corolla",
    "color": "Plata",
    "categoria": {
      "id": 2,
      "nombre": "Sedan",
      "tarifa_diaria": 120.00
    },
    "sucursal": {
      "id": 1,
      "nombre": "Sede Cercado"
    }
  },
  "vendedor": {
    "dni": "87654321",
    "nombre": "Carlos",
    "apellido": "Rodriguez",
    "sucursal_id": 1
  },
  "seguros": [
    {
      "seguro_id": 1,
      "nombre": "Cobertura Total",
      "costo_diario": 28.00,
      "subtotal": 75.00
    }
  ],
  "pagos": [
    {
      "pago_id": 1,
      "monto": 350.00,
      "metodo_pago": "tarjeta",
      "estado": "confirmado",
      "fecha_pago": "2025-03-05"
    }
  ]
}'::jsonb),
(2, '{
  "codigo_solicitud": "SOL-2026-002",
  "tiempo_alquiler": 4,
  "precio_total": 300.00,
  "estado": "aprobada",
  "fechas": {
    "solicitud": "2025-04-04",
    "inicio": "2025-04-06",
    "fin": "2025-04-10"
  },
  "cliente": {
    "dni": "69645328",
    "nombre": "Luis",
    "apellido": "Quispe Mamani",
    "telefono": "987654321",
    "licencia": "LIC010"
  },
  "carro": {
    "placa": "DEF456",
    "marca": "Hyundai",
    "modelo": "Accent",
    "color": "Negro",
    "categoria": {
      "id": 1,
      "nombre": "Economico",
      "tarifa_diaria": 85.00
    },
    "sucursal": {
      "id": 1,
      "nombre": "Sede Cercado"
    }
  },
  "vendedor": {
    "dni": "76543218",
    "nombre": "Rosa",
    "apellido": "Diaz",
    "sucursal_id": 1
  },
  "seguros": [
    {
      "seguro_id": 2,
      "nombre": "Responsabilidad Civil",
      "costo_diario": 12.00,
      "subtotal": 48.00
    }
  ],
  "pagos": [
    {
      "pago_id": 2,
      "monto": 300.00,
      "metodo_pago": "yape",
      "estado": "confirmado",
      "fecha_pago": "2025-04-04"
    }
  ]
}'::jsonb);

-- 4. Consulta A: Extracción de campos anidados con operadores -> y ->>
SELECT
    solicitud_id,
    datos_solicitud -> 'carro' AS objeto_carro_json,
    datos_solicitud ->> 'codigo_solicitud' AS codigo_solicitud,
    datos_solicitud ->> 'estado' AS estado_solicitud,
    datos_solicitud -> 'cliente' ->> 'nombre' AS cliente_nombre,
    datos_solicitud -> 'carro' ->> 'placa' AS placa,
    datos_solicitud -> 'carro' ->> 'color' AS color,
    datos_solicitud -> 'carro' -> 'categoria' ->> 'nombre' AS categoria,
    datos_solicitud -> 'carro' -> 'sucursal' ->> 'nombre' AS sucursal
FROM solicitud_doc
WHERE datos_solicitud -> 'carro' -> 'categoria' ->> 'nombre' = 'Sedan'
  AND datos_solicitud -> 'carro' -> 'sucursal' ->> 'nombre' = 'Sede Cercado';

-- 5. Consulta B: Búsqueda por contención (@>) que aprovecha el índice GIN
SELECT
    solicitud_id,
    datos_solicitud ->> 'codigo_solicitud' AS codigo,
    datos_solicitud -> 'cliente' ->> 'nombre' AS cliente,
    datos_solicitud ->> 'precio_total' AS total
FROM solicitud_doc
WHERE datos_solicitud @> '{"carro": {"sucursal": {"nombre": "Sede Cercado"}}}'::jsonb;
