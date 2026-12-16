
-- 1. Conteo de registros cargados vs esperados
SELECT 'categorias'      AS tabla, COUNT(*) AS cargados, 12    AS esperados FROM categorias
UNION ALL
SELECT 'clientes'        AS tabla, COUNT(*) AS cargados, 1500  AS esperados FROM clientes
UNION ALL
SELECT 'productos'       AS tabla, COUNT(*) AS cargados, 360   AS esperados FROM productos
UNION ALL
SELECT 'pedidos'         AS tabla, COUNT(*) AS cargados, 6000  AS esperados FROM pedidos
UNION ALL
SELECT 'detalles_pedido' AS tabla, COUNT(*) AS cargados, 18000 AS esperados FROM detalles_pedido
UNION ALL
SELECT 'pagos'           AS tabla, COUNT(*) AS cargados, 5753  AS esperados FROM pagos;

-- 2. Estado de las secuencias IDENTITY 
SELECT 'categorias'      AS tabla, (SELECT MAX(categoria_id) FROM categorias)      AS max_id, last_value AS seq_actual FROM categorias_categoria_id_seq
UNION ALL
SELECT 'clientes'        AS tabla, (SELECT MAX(cliente_id) FROM clientes)          AS max_id, last_value AS seq_actual FROM clientes_cliente_id_seq
UNION ALL
SELECT 'productos'       AS tabla, (SELECT MAX(producto_id) FROM productos)        AS max_id, last_value AS seq_actual FROM productos_producto_id_seq
UNION ALL
SELECT 'pedidos'         AS tabla, (SELECT MAX(pedido_id) FROM pedidos)            AS max_id, last_value AS seq_actual FROM pedidos_pedido_id_seq
UNION ALL
SELECT 'detalles_pedido' AS tabla, (SELECT MAX(detalle_id) FROM detalles_pedido)   AS max_id, last_value AS seq_actual FROM detalles_pedido_detalle_id_seq
UNION ALL
SELECT 'pagos'           AS tabla, (SELECT MAX(pago_id) FROM pagos)                AS max_id, last_value AS seq_actual FROM pagos_pago_id_seq;

-- 3. Prueba de insercion automatica con ROLLBACK
BEGIN;
INSERT INTO categorias (nombre, descripcion, activa)
VALUES ('Categoria Prueba', 'Prueba de secuencia tras carga CSV', true)
RETURNING categoria_id AS nuevo_id_generado;
ROLLBACK;
