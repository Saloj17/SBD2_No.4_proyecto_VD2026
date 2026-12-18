const fs = require('fs');
const path = require('path');
const { grafo } = require('../db');

// Las restricciones se leen de database/neo4j/01_constraints.cypher.
// El driver ejecuta una sentencia a la vez, por eso se separan por ";"
const archivo = path.join(__dirname, '../../../neo4j/01_constraints.cypher');
const RESTRICCIONES = fs.readFileSync(archivo, 'utf8')
  .split(';').map((s) => s.trim()).filter(Boolean);

// Borra solo los nodos del proyecto, en lotes, para no llenar la memoria
// con una única transacción gigante. DETACH DELETE elimina también sus relaciones.
const BORRAR_GRAFO = `
  MATCH (n) WHERE n:Cliente OR n:Categoria OR n:Producto OR n:Pedido OR n:Pago
  CALL (n) { DETACH DELETE n } IN TRANSACTIONS OF 5000 ROWS`;

// Cada paso recibe un arreglo de filas ($filas) y lo recorre con UNWIND.
// MERGE sobre el id (con restricción única) garantiza que no haya duplicados
// aunque un paso se ejecute más de una vez. toInteger/toFloat aseguran el tipo,
// porque el driver de JS envía todos los números como Float.
const PASOS = [
  {
    nombre: 'categorias',
    cypher: `
      UNWIND $filas AS f
      MERGE (c:Categoria {categoria_id: toInteger(f.categoria_id)})
      SET c.nombre = f.nombre, c.activa = f.activa`,
  },
  {
    nombre: 'productos',
    cypher: `
      UNWIND $filas AS f
      MATCH (cat:Categoria {categoria_id: toInteger(f.categoria_id)})
      MERGE (p:Producto {producto_id: toInteger(f.producto_id)})
      SET p.nombre = f.nombre, p.precio = toFloat(f.precio),
          p.existencias = toInteger(f.existencias), p.activo = f.activo
      MERGE (p)-[:PERTENECE_A]->(cat)`,
  },
  {
    nombre: 'clientes',
    cypher: `
      UNWIND $filas AS f
      MERGE (c:Cliente {cliente_id: toInteger(f.cliente_id)})
      SET c.nombres = f.nombres, c.apellidos = f.apellidos,
          c.correo = f.correo, c.estado = f.estado`,
  },
  {
    nombre: 'pedidos',
    cypher: `
      UNWIND $filas AS f
      MATCH (c:Cliente {cliente_id: toInteger(f.cliente_id)})
      MERGE (p:Pedido {pedido_id: toInteger(f.pedido_id)})
      SET p.fecha = localdatetime(f.fecha_pedido), p.estado = f.estado, p.total = toFloat(f.total)
      MERGE (c)-[:REALIZA]->(p)`,
  },
  {
    nombre: 'detalles',
    cypher: `
      UNWIND $filas AS f
      MATCH (pe:Pedido   {pedido_id:   toInteger(f.pedido_id)})
      MATCH (pr:Producto {producto_id: toInteger(f.producto_id)})
      MERGE (pe)-[r:CONTIENE]->(pr)
      SET r.cantidad = toInteger(f.cantidad), r.precio_unitario = toFloat(f.precio_unitario)`,
  },
  {
    nombre: 'pagos',
    cypher: `
      UNWIND $filas AS f
      MATCH (pe:Pedido {pedido_id: toInteger(f.pedido_id)})
      MERGE (pa:Pago {pago_id: toInteger(f.pago_id)})
      SET pa.fecha = localdatetime(f.fecha_pago), pa.metodo_pago = f.metodo_pago,
          pa.monto = toFloat(f.monto), pa.estado = f.estado, pa.referencia = f.referencia
      MERGE (pe)-[:TIENE_PAGO]->(pa)`,
  },
];

const TAM_LOTE = 2000;

// Reconstruye el grafo completo a partir de los datos leídos de PostgreSQL.
async function sincronizarNeo4j(datos) {
  const sesion = grafo.session();
  try {
    for (const r of RESTRICCIONES) await sesion.run(r);
    // CALL ... IN TRANSACTIONS solo se permite en transacciones implícitas (session.run)
    await sesion.run(BORRAR_GRAFO);

    // El orden importa: primero los nodos a los que apuntan las relaciones
    for (const { nombre, cypher } of PASOS) {
      const filas = datos[nombre];
      for (let i = 0; i < filas.length; i += TAM_LOTE) {
        const lote = filas.slice(i, i + TAM_LOTE);
        await sesion.executeWrite((tx) => tx.run(cypher, { filas: lote }));
      }
    }

    // Conteo final directamente desde Neo4j, para comprobar contra PostgreSQL
    const nodos = await sesion.run(
      'MATCH (n) RETURN labels(n)[0] AS etiqueta, count(*) AS total ORDER BY etiqueta');
    const relaciones = await sesion.run(
      'MATCH ()-[r]->() RETURN type(r) AS tipo, count(*) AS total ORDER BY tipo');
    return {
      nodos: Object.fromEntries(nodos.records.map((r) => [r.get('etiqueta'), r.get('total')])),
      relaciones: Object.fromEntries(relaciones.records.map((r) => [r.get('tipo'), r.get('total')])),
    };
  } finally {
    await sesion.close();
  }
}

module.exports = { sincronizarNeo4j };
