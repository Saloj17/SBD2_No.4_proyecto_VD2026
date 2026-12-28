import { Router } from 'express';
import * as servicio from '../services/pedidos';
import { enteroPositivo } from '../utils/validacion';

const router = Router();
router.post('/', async (req, res) => { res.status(201).json(await servicio.registrarPedido(req.body)); });
router.get('/', async (req, res) => { res.json(await servicio.listarPedidos(req.query)); });
router.get('/:id', async (req, res) => {
  res.json(await servicio.obtenerPedido(enteroPositivo(req.params.id, 'id')));
});
router.patch('/:id/estado', async (req, res) => {
  res.json(await servicio.actualizarEstadoPedido(enteroPositivo(req.params.id, 'id'), req.body));
});
export default router;
