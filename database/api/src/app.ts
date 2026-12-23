import express from 'express';
import productos from './routes/productos';
import grafo from './routes/grafo';
import especificaciones from './routes/especificaciones';
import sincronizacion from './routes/sincronizacion';
import { manejarError } from './utils/errores';

const app = express();
app.use(express.json());

app.get('/salud', (_req, res) => { res.json({ estado: 'OK' }); });
app.use('/productos', productos);
app.use('/especificaciones', especificaciones);
app.use('/grafo', grafo);
app.use('/sincronizacion', sincronizacion);
app.use((_req, res) => { res.status(404).json({ error: 'Ruta no encontrada' }); });
app.use(manejarError);

export default app;
