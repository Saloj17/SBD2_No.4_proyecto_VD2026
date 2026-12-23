import express from 'express';
import productos from './routes/productos';
import grafo from './routes/grafo';
import especificaciones from './routes/especificaciones';
import clientes from './routes/clientes';
import pedidos from './routes/pedidos';
import pagos from './routes/pagos';
import ordenesConsolidadas from './routes/ordenes-consolidadas';
import sincronizacion from './routes/sincronizacion';
import { manejarError } from './utils/errores';

const app = express();
app.use(express.json());

app.get('/salud', (_req, res) => { res.json({ estado: 'OK' }); });
app.use('/clientes', clientes);
app.use('/productos', productos);
app.use('/pedidos', pedidos);
app.use('/pagos', pagos);
app.use('/especificaciones', especificaciones);
app.use('/ordenes-consolidadas', ordenesConsolidadas);
app.use('/grafo', grafo);
app.use('/sincronizacion', sincronizacion);
app.use((_req, res) => { res.status(404).json({ error: 'Ruta no encontrada' }); });
app.use(manejarError);

export default app;
