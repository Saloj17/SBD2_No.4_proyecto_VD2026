import { Router } from 'express';
import * as servicio from '../services/pagos';
import { enteroPositivo } from '../utils/validacion';

const router = Router();
router.post('/', async (req, res) => { res.status(201).json(await servicio.registrarPago(req.body)); });
router.get('/', async (req, res) => { res.json(await servicio.listarPagos(req.query)); });
router.get('/:id', async (req, res) => {
  res.json(await servicio.obtenerPago(enteroPositivo(req.params.id, 'id')));
});
router.patch('/:id/estado', async (req, res) => {
  res.json(await servicio.actualizarEstadoPago(enteroPositivo(req.params.id, 'id'), req.body));
});
export default router;
