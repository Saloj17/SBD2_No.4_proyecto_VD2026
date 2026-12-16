
BEGIN;

TRUNCATE TABLE
    pagos,
    detalles_pedido,
    pedidos,
    productos,
    clientes,
    categorias
RESTART IDENTITY CASCADE;

-- 1. Categorias
COPY categorias (categoria_id, nombre, descripcion, activa)
FROM '/csv/categorias.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ENCODING 'UTF8');

-- 2. Clientes
COPY clientes (cliente_id, nombres, apellidos, correo, telefono, fecha_registro, estado)
FROM '/csv/clientes.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ENCODING 'UTF8');

-- 3. Productos
COPY productos (producto_id, categoria_id, nombre, descripcion, precio, existencias, activo, fecha_creacion)
FROM '/csv/productos.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ENCODING 'UTF8');

-- 4. Pedidos
COPY pedidos (pedido_id, cliente_id, fecha_pedido, estado, total)
FROM '/csv/pedidos.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ENCODING 'UTF8');

-- 5. Detalles de pedido
COPY detalles_pedido (detalle_id, pedido_id, producto_id, cantidad, precio_unitario, subtotal)
FROM '/csv/detalles_pedido.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ENCODING 'UTF8');

-- 6. Pagos
COPY pagos (pago_id, pedido_id, fecha_pago, metodo_pago, monto, estado, referencia)
FROM '/csv/pagos.csv'
WITH (FORMAT csv, HEADER true, DELIMITER ',', QUOTE '"', ENCODING 'UTF8');

-- Sincronizacion de secuencias IDENTITY tras insertar IDs explicitos desde los CSV
SELECT setval(pg_get_serial_sequence('categorias', 'categoria_id'), COALESCE((SELECT MAX(categoria_id) FROM categorias), 1), true);
SELECT setval(pg_get_serial_sequence('clientes', 'cliente_id'), COALESCE((SELECT MAX(cliente_id) FROM clientes), 1), true);
SELECT setval(pg_get_serial_sequence('productos', 'producto_id'), COALESCE((SELECT MAX(producto_id) FROM productos), 1), true);
SELECT setval(pg_get_serial_sequence('pedidos', 'pedido_id'), COALESCE((SELECT MAX(pedido_id) FROM pedidos), 1), true);
SELECT setval(pg_get_serial_sequence('detalles_pedido', 'detalle_id'), COALESCE((SELECT MAX(detalle_id) FROM detalles_pedido), 1), true);
SELECT setval(pg_get_serial_sequence('pagos', 'pago_id'), COALESCE((SELECT MAX(pago_id) FROM pagos), 1), true);

COMMIT;
