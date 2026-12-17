db.createCollection("especificaciones_productos");
db.especificaciones_productos.createIndex({ producto_id: 1 }, { unique: true });
db.createCollection("ordenes_consolidadas");
db.ordenes_consolidadas.createIndex({ pedido_id: 1 }, { unique: true });