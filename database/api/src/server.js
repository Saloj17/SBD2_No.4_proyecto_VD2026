const express = require('express');
const app = express();
app.use(express.json());

app.use('/productos', require('./routes/productos'));
app.use('/sincronizacion', require('./routes/sincronizacion'));
app.use('/grafo', require('./routes/grafo'));

// Manejo de errores de todas las rutas
app.use((err, req, res, next) => {
  console.error(err.message);
  // Códigos 22xxx y 23xxx de PostgreSQLen donde hay datos inválidos o restricción violada
  if (/^2[23]/.test(err.code)) return res.status(400).json({ error: err.message });
  if (err.status) return res.status(err.status).json({ error: 'Solicitud inválida' });
  // 503 cuando MongoDB o Neo4j no responden
  const caido = err.name?.startsWith('Mongo') || err.code === 'ServiceUnavailable';
  res.status(caido ? 503 : 500).json({ error: 'Error en la base de datos o en el servidor' });
});

const puerto = process.env.PORT || 3000;
app.listen(puerto, () => console.log(`API en http://localhost:${puerto}`));
