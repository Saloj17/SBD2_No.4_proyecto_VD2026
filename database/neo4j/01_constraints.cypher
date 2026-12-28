// Restricciones de unicidad por id
CREATE CONSTRAINT cliente_id   IF NOT EXISTS FOR (n:Cliente)   REQUIRE n.cliente_id   IS UNIQUE;
CREATE CONSTRAINT categoria_id IF NOT EXISTS FOR (n:Categoria) REQUIRE n.categoria_id IS UNIQUE;
CREATE CONSTRAINT producto_id  IF NOT EXISTS FOR (n:Producto)  REQUIRE n.producto_id  IS UNIQUE;
CREATE CONSTRAINT pedido_id    IF NOT EXISTS FOR (n:Pedido)    REQUIRE n.pedido_id    IS UNIQUE;
CREATE CONSTRAINT pago_id      IF NOT EXISTS FOR (n:Pago)      REQUIRE n.pago_id      IS UNIQUE;
