// 1. Pedidos de un cliente, con los documentos embebidos.
printjson(db.ordenes_consolidadas.find(
  { "cliente.cliente_id": 1273 }, { _id: 0 }
).sort({ pedido_id: 1 }).toArray());

// 2. Pedidos que incluyen un producto en su arreglo.
printjson(db.ordenes_consolidadas.find(
  { productos: { $elemMatch: { producto_id: 137 } } },
  { _id: 0, pedido_id: 1, estado: 1, "productos.$": 1 }
).sort({ pedido_id: 1 }).limit(10).toArray());

// 3. Cantidad y monto de pagos por método y estado.
printjson(db.ordenes_consolidadas.aggregate([
  { $unwind: "$pagos" },
  { $group: {
    _id: { metodo_pago: "$pagos.metodo_pago", estado: "$pagos.estado" },
    cantidad: { $sum: 1 }, monto: { $sum: "$pagos.monto" }
  } },
  { $project: {
    _id: 0, metodo_pago: "$_id.metodo_pago", estado: "$_id.estado",
    cantidad: 1, monto: { $round: ["$monto", 2] }
  } },
  { $sort: { metodo_pago: 1, estado: 1 } }
]).toArray());
