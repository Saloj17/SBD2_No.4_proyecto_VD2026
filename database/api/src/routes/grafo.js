const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const neo4j = require('neo4j-driver');
const { grafo } = require('../db');

// Importa las consultas de database/neo4j/consultas.cypher, que están comentadas con "// @nombre"
const archivo = path.join(__dirname, '../../../neo4j/consultas.cypher');

// agrega las consultas al objeto CONSULTAS, con el nombre como clave y el cypher como valor
const CONSULTAS = {};
for (const [, nombre, cypher] of fs.readFileSync(archivo, 'utf8')
  .matchAll(/^\/\/ @(\w+).*\r?\n([\s\S]*?);[ \t]*\r?$/gm)) {
  CONSULTAS[nombre] = cypher;
}

const ejecutar = async (cypher, params = {}) => {
  const { records } = await grafo.executeQuery(cypher, params, { routing: 'READ' });
  return records.map((r) => r.toObject());
};

const limite = (req, defecto = 10) =>
  neo4j.int(Math.min(Math.max(parseInt(req.query.limite) || defecto, 1), 100));

router.param('id', (req, res, next, id) =>
  /^[1-9]\d{0,8}$/.test(id) ? next() : res.status(400).json({ error: 'El id debe ser un entero positivo' }));

const clienteExiste = async (id) =>
  (await ejecutar('MATCH (c:Cliente {cliente_id: toInteger($id)}) RETURN c.cliente_id AS id', { id }))
    .length > 0;

const noEncontrado = (res) =>
  res.status(404).json({ error: 'Cliente no encontrado en el grafo (¿falta POST /sincronizacion?)' });

// 1
router.get('/clientes/:id/pedidos', async (req, res) => {
  const pedidos = await ejecutar(CONSULTAS.pedidosCliente, { cliente_id: neo4j.int(req.params.id) });
  if (!pedidos.length && !(await clienteExiste(req.params.id))) return noEncontrado(res);
  res.json({ cliente_id: Number(req.params.id), total_pedidos: pedidos.length, pedidos });
});

// 2
router.get('/productos/mas-vendidos', async (req, res) => {
  res.json(await ejecutar(CONSULTAS.topProductos, { limite: limite(req) }));
});

router.get('/categorias/movimiento', async (req, res) => {
  res.json(await ejecutar(CONSULTAS.topCategorias, { limite: limite(req, 12) }));
});

// 3
router.get('/clientes/:id/similares', async (req, res) => {
  const similares = await ejecutar(CONSULTAS.clientesSimilares, { cliente_id: neo4j.int(req.params.id), limite: limite(req) });
  if (!similares.length && !(await clienteExiste(req.params.id))) return noEncontrado(res);
  res.json(similares);
});

router.get('/clientes/:id/recomendaciones', async (req, res) => {
  const recomendaciones = await ejecutar(CONSULTAS.recomendaciones, { cliente_id: neo4j.int(req.params.id), limite: limite(req) });
  if (!recomendaciones.length && !(await clienteExiste(req.params.id))) return noEncontrado(res);
  res.json(recomendaciones);
});

// 4
router.get('/clientes/:id/pedidos-pagos', async (req, res) => {
  const filas = await ejecutar(CONSULTAS.pedidosConPagos, { cliente_id: neo4j.int(req.params.id) });
  if (!filas.length) {
    if (!(await clienteExiste(req.params.id))) return noEncontrado(res);
    return res.json({ cliente_id: Number(req.params.id), pedidos: [] });
  }
  const { cliente_id, cliente } = filas[0];
  const pedidos = filas.map(({ cliente_id: _, cliente: __, ...p }) => p);
  res.json({ cliente_id, cliente, total_pedidos: pedidos.length, pedidos });
});

module.exports = router;
