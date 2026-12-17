const router = require('express').Router();
const { pg, especificaciones } = require('../db');

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const datosValidos = (b) =>
  esObjeto(b.especificaciones) && Array.isArray(b.variantes) && b.variantes.every(esObjeto);
const idValido = (v) => /^[1-9]\d{0,8}$/.test(v);

// updateOne y upsert es donde se crea o completa el documento sin duplicarlo
const guardar = (producto_id, { especificaciones: specs, variantes }) =>
  especificaciones().updateOne(
    { producto_id },
    { $set: { especificaciones: specs, variantes } },
    { upsert: true },
  );

const buscar = async (id) =>
  (await pg.query('SELECT * FROM productos WHERE producto_id = $1', [id])).rows[0];

router.param('id', (req, res, next, id) =>
  idValido(id) ? next() : res.status(400).json({ error: 'El id debe ser un entero positivo' }));

router.post('/', async (req, res) => {
  const b = req.body || {};
  const { categoria_id, nombre, descripcion = '', precio, existencias = 0 } = b;
  if (!categoria_id || !nombre || precio === undefined) {
    return res.status(400).json({ error: 'categoria_id, nombre y precio son obligatorios' });
  }

  // PostgreSQL si falla, el error sale de inmediato y no se toca MongoDB
  const { rows: [producto] } = await pg.query(
    `INSERT INTO productos (categoria_id, nombre, descripcion, precio, existencias)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [categoria_id, nombre, descripcion, precio, existencias],
  );

  // MongoDB, con el mismo producto_id y si falla, el producto se conserva
  const pendiente = {
    producto,
    aviso: 'Falta registrar especificaciones y variantes',
    reintentar: `PUT /productos/${producto.producto_id}/especificaciones`,
  };
  if (!datosValidos(b)) return res.status(201).json(pendiente);
  try {
    await guardar(producto.producto_id, b);
    res.status(201).json({ producto, especificaciones: b.especificaciones, variantes: b.variantes });
  } catch (e) {
    console.error('MongoDB:', e.message);
    res.status(201).json(pendiente);
  }
});

router.get('/', async (req, res) => {
  const limite = Math.min(Math.max(parseInt(req.query.limite) || 20, 1), 100);
  const pagina = Math.max(parseInt(req.query.pagina) || 1, 1);
  const { rows } = await pg.query(
    'SELECT * FROM productos ORDER BY producto_id LIMIT $1 OFFSET $2',
    [limite, (pagina - 1) * limite],
  );
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const producto = await buscar(req.params.id);
  if (!producto) return res.status(404).json({ error: 'Producto no encontrado' });
  res.json(producto);
});

router.put('/:id/especificaciones', async (req, res) => {
  const b = req.body || {};
  if (!datosValidos(b)) {
    return res.status(400).json({ error: 'Envíe especificaciones  y variantes' });
  }
  const id = Number(req.params.id);
  if (!(await buscar(id))) return res.status(404).json({ error: 'Producto no encontrado en PostgreSQL' });
  await guardar(id, b);
  res.json({ producto_id: id, especificaciones: b.especificaciones, variantes: b.variantes });
});

router.get('/:id/especificaciones', async (req, res) => {
  const doc = await especificaciones().findOne(
    { producto_id: Number(req.params.id) }, { projection: { _id: 0 } });
  if (!doc) return res.status(404).json({ error: 'El producto no tiene especificaciones' });
  res.json(doc);
});

module.exports = router;
