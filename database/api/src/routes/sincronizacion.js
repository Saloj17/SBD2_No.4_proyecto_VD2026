const router = require('express').Router();
const { leerPostgres } = require('../sync/postgres');
const { sincronizarNeo4j } = require('../sync/neo4j');

// Aquí se agrega la sincronización de ordenes_consolidadas (MongoDB):
const destinos = {
  neo4j: sincronizarNeo4j,
};

router.post('/', async (req, res) => {
  const inicio = Date.now();

  let datos;
  try {
    datos = await leerPostgres();
  } catch (e) {
    console.error('PostgreSQL:', e.message);
    return res.status(500).json({ postgres: { estado: 'ERROR', error: e.message } });
  }

  const resultado = {
    postgres: {
      estado: 'OK',
      registros: Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.length])),
    },
  };

  let todoOk = true;
  for (const [motor, sincronizar] of Object.entries(destinos)) {
    const t = Date.now();
    try {
      resultado[motor] = { estado: 'OK', ...(await sincronizar(datos)), ms: Date.now() - t };
    } catch (e) {
      console.error(`${motor}:`, e.message);
      resultado[motor] = { estado: 'ERROR', error: e.message, ms: Date.now() - t };
      todoOk = false;
    }
  }

  resultado.duracion_ms = Date.now() - inicio;
  res.status(todoOk ? 200 : 502).json(resultado);
});

module.exports = router;
