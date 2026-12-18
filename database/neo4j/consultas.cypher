:param cliente_id => 1273;
:param limite => 10;

// @pedidosCliente - 1. Pedidos de un cliente y sus productos
MATCH (:Cliente {cliente_id: $cliente_id})-[:REALIZA]->(p:Pedido)
RETURN p.pedido_id AS pedido_id, toString(p.fecha) AS fecha, p.estado AS estado, p.total AS total,
       [(p)-[r:CONTIENE]->(pr:Producto) |
         pr {.producto_id, .nombre, cantidad: r.cantidad, precio_unitario: r.precio_unitario}] AS productos
ORDER BY fecha DESC;

// 1. Versión visual
MATCH ruta = (c:Cliente {cliente_id: $cliente_id})-[:REALIZA]->(:Pedido)-[:CONTIENE]->(:Producto)
RETURN ruta;

// @topProductos - 2a. Productos más vendidos
MATCH (p:Pedido)-[r:CONTIENE]->(pr:Producto)-[:PERTENECE_A]->(cat:Categoria)
WHERE p.estado <> 'CANCELADO'
RETURN pr.producto_id AS producto_id, pr.nombre AS nombre, cat.nombre AS categoria,
       sum(r.cantidad) AS unidades, count(p) AS pedidos,
       round(sum(r.cantidad * r.precio_unitario), 2) AS ingresos
ORDER BY unidades DESC, ingresos DESC
LIMIT $limite;

// @topCategorias - 2b. Categorías con mayor movimiento
MATCH (p:Pedido)-[r:CONTIENE]->(:Producto)-[:PERTENECE_A]->(cat:Categoria)
WHERE p.estado <> 'CANCELADO'
RETURN cat.categoria_id AS categoria_id, cat.nombre AS nombre,
       sum(r.cantidad) AS unidades, count(DISTINCT p) AS pedidos,
       round(sum(r.cantidad * r.precio_unitario), 2) AS ingresos
ORDER BY unidades DESC
LIMIT $limite;

// @clientesSimilares - 3a. Clientes con compras similares
MATCH (c:Cliente {cliente_id: $cliente_id})-[:REALIZA]->(p1:Pedido)-[:CONTIENE]->(prod:Producto)
      <-[:CONTIENE]-(p2:Pedido)<-[:REALIZA]-(otro:Cliente)
WHERE otro <> c AND p1.estado <> 'CANCELADO' AND p2.estado <> 'CANCELADO'
RETURN otro.cliente_id AS cliente_id, otro.nombres + ' ' + otro.apellidos AS nombre,
       count(DISTINCT prod) AS productos_en_comun,
       collect(DISTINCT prod.nombre) AS productos
ORDER BY productos_en_comun DESC, cliente_id
LIMIT $limite;

// @recomendaciones - 3b. Recomendaciones de productos
MATCH (c:Cliente {cliente_id: $cliente_id})-[:REALIZA]->(p1:Pedido)-[:CONTIENE]->(prod:Producto)
      <-[:CONTIENE]-(p2:Pedido)<-[:REALIZA]-(otro:Cliente)
WHERE otro <> c AND p1.estado <> 'CANCELADO' AND p2.estado <> 'CANCELADO'
WITH c, otro, count(DISTINCT prod) AS en_comun
ORDER BY en_comun DESC
LIMIT 25
MATCH (otro)-[:REALIZA]->(p3:Pedido)-[:CONTIENE]->(rec:Producto)-[:PERTENECE_A]->(cat:Categoria)
WHERE p3.estado <> 'CANCELADO' AND rec.activo AND rec.existencias > 0
  AND NOT EXISTS { (c)-[:REALIZA]->(:Pedido)-[:CONTIENE]->(rec) }
WITH DISTINCT otro, en_comun, rec, cat
RETURN rec.producto_id AS producto_id, rec.nombre AS nombre, cat.nombre AS categoria,
       rec.precio AS precio, count(otro) AS recomendado_por, sum(en_comun) AS puntaje
ORDER BY puntaje DESC, recomendado_por DESC, producto_id
LIMIT $limite;

// @pedidosConPagos - 4. Pedidos de un cliente con productos y pagos
MATCH (c:Cliente {cliente_id: $cliente_id})-[:REALIZA]->(p:Pedido)
RETURN c.cliente_id AS cliente_id, c.nombres + ' ' + c.apellidos AS cliente,
       p.pedido_id AS pedido_id, toString(p.fecha) AS fecha, p.estado AS estado, p.total AS total,
       [(p)-[r:CONTIENE]->(pr:Producto)-[:PERTENECE_A]->(cat:Categoria) |
         pr {.producto_id, .nombre, categoria: cat.nombre,
             cantidad: r.cantidad, precio_unitario: r.precio_unitario,
             subtotal: round(r.cantidad * r.precio_unitario, 2)}] AS productos,
       [(p)-[:TIENE_PAGO]->(pa:Pago) |
         pa {.pago_id, .metodo_pago, .monto, .estado, .referencia, fecha: toString(pa.fecha)}] AS pagos,
       round(reduce(suma = 0.0, monto IN
         [(p)-[:TIENE_PAGO]->(pa:Pago {estado: 'APROBADO'}) | pa.monto] | suma + monto), 2) AS total_pagado
ORDER BY fecha DESC;

// 4. Versión visual
MATCH (c:Cliente {cliente_id: $cliente_id})-[r1:REALIZA]->(p:Pedido)
OPTIONAL MATCH (p)-[r2:CONTIENE]->(pr:Producto)
OPTIONAL MATCH (p)-[r3:TIENE_PAGO]->(pa:Pago)
RETURN c, r1, p, r2, pr, r3, pa;

// Verificación: total de nodos
MATCH (n) RETURN labels(n)[0] AS etiqueta, count(*) AS total ORDER BY etiqueta;

// Verificación: total de relaciones
MATCH ()-[r]->() RETURN type(r) AS tipo, count(*) AS total ORDER BY tipo;
