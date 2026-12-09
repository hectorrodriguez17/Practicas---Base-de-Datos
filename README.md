# Practicas---Base-de-Datos
- Héctor Ricardo Rodríguez Gaytán
- José Ernesto Medina Ramos
- Diego Emanuel Belzu Cayllahua (SusanoPeruano)
- Paolo Enrique Mamani Ruedas
- Diego Cristopher Urday Palomino


--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------
# API Backend de Gestión de Datos y Optimización - Concesionaria

Sistema backend para la gestión integral de alquiler de vehículos desarrollado bajo arquitectura relacional e híbrida (NoSQL con `JSONB`), implementando transacciones ACID, consultas SQL puras (sin ORM), optimización mediante índices y documentación interactiva con Swagger UI.

---

## Tecnologías Utilizadas

* **Entorno de ejecución:** Node.js (v18+)
* **Framework Backend:** Express.js
* **Base de Datos:** PostgreSQL (Modelo Relacional + `JSONB`)
* **Driver de Conexión:** `pg` (`node-postgres` con SQL puro, sin ORM)
* **Documentación API:** Swagger UI (`swagger-ui-express` - OpenAPI 3.0)
* **Control de Versiones:** Git & GitHub

---

## Estructura del Repositorio

```text
├── API/
│   ├── conexion.js          # Configuración del Pool de conexiones hacia PostgreSQL
│   ├── server.js            # Servidor Express, definición de endpoints y Swagger UI
│   ├── package.json         # Dependencias y metadatos del proyecto Node.js
│   └── package-lock.json    # Versiones exactas de las librerías instaladas
├── Tablas.sql               # DDL: 12 tablas normalizadas (3FN), PK, FK, CHECK, UNIQUE e índices B-Tree
├── Sequence.sql             # Secuencias para autogeneración de IDs (solicitud_seq, pago_seq, bonoc)
├── 02_dml_poblado.sql       # DML: Poblado y actualización de registros maestros y transaccionales
├── 03_nosql_solicitud.sql   # Módulo híbrido NoSQL: tabla solicitud_doc (JSONB) e índice GIN
└── README.md                # Guía de configuración y ejecución del proyecto
```
- Instrucciones de Configuración e Instalación:

   1. Requisitos previos
   Tener instalado Node.js y npm.

   Tener instalado PostgreSQL y pgAdmin 4.


- Configurar la Base de Datos en PostgreSQL:

Abre pgAdmin 4 y crea una base de datos vacía llamada Concesionaria.
Abre el Query Tool sobre la base de datos Concesionaria y ejecuta los scripts SQL en el siguiente orden estricto:

Tablas.sql (crea las 12 tablas relacionales, restricciones e índices B-Tree).

Sequence.sql (crea las secuencias iniciando en 6 para evitar colisiones).

02_dml_poblado.sql (inserta los 5 registros base y actualiza estados para reportes).

03_nosql_solicitud.sql (crea la tabla documental solicitud_doc con JSONB e índice GIN).

- Configurar la conexión del Backend (API/conexion.js)
  Verifica que las credenciales en API/conexion.js coincidan con tu servidor local de PostgreSQL:

```text
const { Pool } = require('pg');

const pool = new Pool({
    user: 'postgres',
    host: 'localhost',
    database: 'Concesionaria',
    password: 'TU_CONTRASEÑA_POSTGRES',
    port: 5432
});

module.exports = pool;
```

- Instalar dependencias y levantar el servidor
  cd API
  npm install
  node server.js
  En la consola aparecerá: API ejecutandose en http://localhost:3000/docs

- Endpoints Disponibles (Swagger UI) para probar todos los servicios en vivo:
 
  GET/api/solicitudesLista todas las solicitudes uniendo 4 tablas mediante INNER JOIN.
  POST/api/solicitudes/completaRegistra solicitud + solicitud_seguro + pago en una transacción ACID (BEGIN / COMMIT / ROLLBACK).
  PUT/api/solicitudes/:idActualiza el estado y precio total de una solicitud existente.
  DELETE/api/solicitudes/:idElimina en cascada ordenada las dependencias y la solicitud dentro de una transacción.
  GET/api/reportes/vendedoresReporte gerencial con JOIN de 3 tablas (vendedor, solicitud, pago), GROUP BY y HAVING COUNT > 1.
  GET/api/reportes/vendedores/csvExporta el ranking de vendedores en formato .csv (UTF-8 con BOM para Excel).
  GET/api/solicitudes/docConsulta expedientes embebidos en JSONB filtrando por sucursal y/o categoria con operador @> e índice GIN.



