import { Router } from 'express';
import * as servicio from '../services/ordenes-consolidadas';
import { enteroPositivo } from '../utils/validacion';

const router = Router();
router.get('/', async (req, res) => { res.json(await servicio.listarOrdenes(req.query)); });
router.get('/resumen-pagos', async (_req, res) => { res.json(await servicio.resumenPagos()); });
router.get('/productos/:id', async (req, res) => {
  res.json(await servicio.ordenesPorProducto(enteroPositivo(req.params.id, 'id'), req.query));
});
router.get('/:id', async (req, res) => {
  res.json(await servicio.obtenerOrden(enteroPositivo(req.params.id, 'id')));
});
export default router;
