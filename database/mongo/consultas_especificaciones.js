// Productos con 24 meses de garantía y conectividad USB-C 
db.especificaciones_productos.find(
  { "especificaciones.garantia_meses": 24, "especificaciones.conectividad": "USB-C" },
  { _id: 0, producto_id: 1, especificaciones: 1 }
);

//  Productos con variante color Azul 
db.especificaciones_productos.find(
  { variantes: { $elemMatch: { color: "Azul" } } },
  { _id: 0, producto_id: 1, "variantes.$": 1 }
);

//  Cantidad de variantes por color 
db.especificaciones_productos.aggregate([
  { $unwind: "$variantes" },
  { $group: { _id: "$variantes.color", total: { $sum: 1 } } },
  { $sort: { total: -1 } }
]);