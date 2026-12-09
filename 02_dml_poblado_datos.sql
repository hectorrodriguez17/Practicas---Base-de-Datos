INSERT INTO categoria (categoria_id, nombre, tarifa_diaria, descripcion)
VALUES
(1, 'Economico', '80.00','Auto compacto ideal para ciudad' ),
(2, 'Sedan', '120.00', 'Auto confortable para viajes y familia'),
(3, 'SUV', '180.00','Camioneta amplia todo terreno'),
(4, 'Pickup', '210.00', 'Camioneta 4x4 para carga y trabajo pesado' ),
(5, 'Lujo', '300.00','Vehiculo ejecutivo de alta gama');

UPDATE categoria
SET tarifa_diaria = 85.00 
WHERE categoria_id = 1;

UPDATE categoria
SET descripcion = 'Sedan ejecutivo y familiar'
WHERE categoria_id = 2;

UPDATE categoria
SET tarifa_diaria = 190.00
WHERE categoria_id = 3;

UPDATE categoria
SET nombre = 'Pickup 4x4'
WHERE categoria_id = 4;

UPDATE categoria
SET tarifa_diaria = 320.00
WHERE categoria_id = 5;


INSERT INTO sucursal (sucursal_id, nombre, direccion, ciudad, telefono) -- Insert para la tabla sucursal respetando los datos solicitados en la tabla
VALUES
(1, 'Sede Cercado', 'Av. Ejercito 105', 'Arequipa', '054214589'),
(2, 'Sede Cayma', 'Av. Cayma 412', 'Arequipa', '054258963'),
(3, 'Sede Yanahuara', 'Calle Misti 210', 'Arequipa', '054274125'),
(4, 'Sede Cerro Colorado', 'Av. Aviacion 850', 'Arequipa', '054312547'),
(5, 'Sede Bustamante', 'Av. Dolores 320', 'Arequipa', '054425874');

--Updates de los datos ya existentes de la tabla sucrusal usando Where y accediendo directamente desde la llave primaria
UPDATE sucursal
SET telefono = '054219999'
WHERE sucursal_id = 1;

UPDATE sucursal
SET direccion = 'Av. Cayma 500'
WHERE sucursal_id = 2;

UPDATE sucursal
SET nombre = 'Sede Yanahuara Plaza'
WHERE sucursal_id = 3;

UPDATE sucursal
SET telefono = '054318888'
WHERE sucursal_id = 4;

UPDATE sucursal
SET direccion = 'Av. Dolores 415'
WHERE sucursal_id = 5;


-- SEGURO (requerida para solicitud_seguro y el POST de la API)
INSERT INTO seguro (seguro_id, nombre, cobertura, costo_diario) 
VALUES
(1, 'Cobertura Total', 'Todo riesgo contra choques, robo y danos a terceros', 25.00),
(2, 'Terceros Basico', 'Responsabilidad civil frente a terceros', 12.00),
(3, 'Proteccion Vidrios y Llantas', 'Cobertura especifica de neumaticos y lunas', 8.00),
(4, 'Asistencia Vial 24/7', 'Grua, auxilio mecanico y cerrajeria', 10.00),
(5, 'Seguro Premium VIP', 'Cobertura total sin deducible + auto reemplazo', 40.00);

UPDATE seguro
SET costo_diario = 28.00
WHERE seguro_id = 1;

UPDATE seguro
SET nombre = 'Responsabilidad Civil' 
WHERE seguro_id = 2;

UPDATE seguro
SET costo_diario = 9.00
WHERE seguro_id = 3;

UPDATE seguro
SET cobertura = 'Grua ilimitada y auxilio mecanico nacional'
WHERE seguro_id = 4;

UPDATE seguro
SET costo_diario = 45.00 
WHERE seguro_id = 5;


INSERT INTO cliente (dni, nombre, apellido, telefono, correo, licencia, direccion, fecha_registro) -- Insert para la tabla cliente respetando los datos solicitados en la tabla
VALUES
('59945620', 'Tulio', 'Perez', '991234567', 'tulio@gmail.com', 'LIC001', 'Arequipa', '2025-01-15'),
('69645328', 'Luis', 'Quispe', '987654321', 'luis@gmail.com', 'LIC010', 'Cayma', '2025-02-10'),
('49975626', 'Sergio', 'Lopez', '976543210', 'sergio@gmail.com', 'LIC003', 'Paucarpata', '2025-03-01'),
('74145223', 'Pablo', 'Torres', '965432109', 'pablo@gmail.com', 'LIC007', 'Hunter', '2025-04-12'),
('90441524', 'Juan', 'Flores', '954321098', 'juan@gmail.com', 'LIC020', 'Arequipa', '2025-05-20');

-- Updates de los datos ya existentes en la tabla cliente usando Where y usando distintos valores para poder actualizar los datos donde se desea (como dni, nombre, licencia, etc)
UPDATE cliente
SET direccion = 'Miraflores'
WHERE dni = '49975626';

UPDATE cliente
SET telefono = '938294067'
WHERE nombre = 'Tulio';

UPDATE cliente
SET apellido = 'Quispe Mamani'
WHERE licencia = 'LIC010';

UPDATE cliente
SET direccion = 'Sachaca'
WHERE direccion = 'Hunter';

UPDATE cliente
SET licencia = 'LIC015'
WHERE nombre = 'Juan';


INSERT INTO vendedor (dni, nombre, apellido, salario, bono, fecha_registro, correo, supervisor_dni, sucursal_id)-- Insert para la tabla vendedor respetando los datos solicitados en la tabla
VALUES
('87654321', 'Carlos', 'Ramos', 1800.50, 200.20, '2025-01-10', 'carlos1@gmail.com', NULL, 1),
('76543218', 'Rosa', 'Diaz', 2000.00, 250.00, '2025-02-15', 'rosa2@gmail.com', '87654321', 1),
('65432187', 'Miguel', 'Soto', 1900.50, 100.20, '2025-03-20', 'miguel3@gmail.com', '87654321', 2),
('54321876', 'Elena', 'Vargas', 2100.00, 300.20, '2025-04-05', 'elena4@gmail.com', NULL, 3),
('43218765', 'Jorge', 'Castro', 1850.50, 180.20, '2025-05-12', 'jorge5@gmail.com', NULL, 4);

--Updates de los datos ya existentes en la tabla vendedor usando WHERE por llave primaria (dni) y por nombre
UPDATE vendedor
SET apellido = 'Rodriguez'
WHERE nombre = 'Carlos';

UPDATE vendedor
SET salario = 1800.00
WHERE dni = '76543218';

UPDATE vendedor
SET correo = 'miguel@gmail.com'
WHERE nombre = 'Miguel';

UPDATE vendedor
SET supervisor_dni = '87654321'
WHERE nombre = 'Elena';

UPDATE vendedor
SET fecha_registro = '2025-05-21'
WHERE dni = '43218765';


INSERT INTO carro (placa, marca, modelo, estado, color, anio, capacidad, kilometraje, categoria_id, sucursal_id)--Insert para la tabla carro respetando los datos solicitados en la tabla
VALUES
('ABC123', 'Toyota', 'Corolla', 'disponible', 'Blanco', 2022, 5, 15000, 2, 1),
('DEF456', 'Hyundai', 'Accent', 'disponible', 'Negro', 2021, 5, 28000, 1, 1),
('GHI789', 'Kia', 'Rio', 'disponible', 'Rojo', 2023, 5, 9500, 1, 2),
('JKL321', 'Nissan', 'Versa', 'disponible', 'Gris', 2022, 5, 19200, 2, 3),
('MNO654', 'Chevrolet', 'Tracker', 'disponible', 'Azul', 2024, 5, 5000, 3, 4);

--Updates de los datos ya existentes en la tabla carro usando Where desde la llave primaria (placa) para modificar color, estado y capacidad
UPDATE carro
SET color = 'Plata'
WHERE placa = 'ABC123';

UPDATE carro
SET estado = 'mantenimiento'
WHERE placa = 'DEF456';

UPDATE carro
SET color = 'Negro Metalizado'
WHERE placa = 'JKL321';

UPDATE carro
SET estado = 'alquilado'
WHERE placa = 'JKL321';

UPDATE carro
SET capacidad = 7
WHERE placa = 'MNO654';


INSERT INTO solicitud (solicitud_id, tiempo_alquiler, precio_total, estado, fecha_solicitud, fecha_inicio, fecha_fin, cliente_dni, placa, vendedor_dni)--Insert para la tabla solicitud respetando las relaciones con cliente, carro y vendedor
VALUES
(1, 3, 350.00, 'pendiente', '2025-03-05', '2025-03-07', '2025-03-10', '59945620', 'ABC123', '87654321'),
(2, 4, 240.00, 'aprobada', '2025-04-04', '2025-04-06', '2025-04-10', '69645328', 'DEF456', '76543218'),
(3, 2, 560.00, 'aprobada', '2025-05-05', '2025-05-07', '2025-05-09', '49975626', 'GHI789', '65432187'),
(4, 2, 180.00, 'pendiente', '2025-06-06', '2025-06-08', '2025-06-10', '74145223', 'JKL321', '54321876'),
(5, 2, 700.00, 'finalizada', '2025-07-07', '2025-07-09', '2025-07-11', '90441524', 'MNO654', '43218765');

--Updates de los datos ya existentes en la tabla solicitud usando Where desde la llave primaria (solicitud_id) para actualisar el estado, precio , fecha_fin y vendedor_dni
UPDATE solicitud
SET estado = 'aprobada'
WHERE solicitud_id = 1;

UPDATE solicitud
SET precio_total = 300.00
WHERE solicitud_id = 2;

UPDATE solicitud
SET fecha_fin = '2025-05-10'
WHERE solicitud_id = 3;

UPDATE solicitud
SET vendedor_dni = '43218765'
WHERE solicitud_id = 4;

UPDATE solicitud
SET estado = 'completada'
WHERE solicitud_id = 5;


INSERT INTO solicitud_seguro (solicitud_id, seguro_id, subtotal)
VALUES
(1, 1, 75.00),
(2, 2, 48.00),
(3, 1, 50.00),
(4, 3, 16.00),
(5, 5, 80.00);


INSERT INTO pago (pago_id, solicitud_id, monto, metodo_pago, estado, fecha_pago)
VALUES
(1, 1, 350.00, 'tarjeta', 'confirmado', '2025-03-05'),
(2, 2, 300.00, 'yape', 'confirmado', '2025-04-04'),
(3, 3, 560.00, 'transferencia', 'confirmado', '2025-05-05'),
(4, 4, 180.00, 'efectivo', 'pendiente', '2025-06-06'),
(5, 5, 700.00, 'tarjeta', 'confirmado', '2025-07-07');
