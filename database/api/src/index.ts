import app from './app';
import { cerrarConexiones } from './db';

const puerto = Number(process.env.PORT || 3000);
const servidor = app.listen(puerto, '0.0.0.0', () => console.log(`API en http://localhost:${puerto}`));

function detener() {
  servidor.close(async () => {
    await cerrarConexiones();
  });
}

process.once('SIGTERM', detener);
process.once('SIGINT', detener);
