import { Router } from 'express';
import * as servicio from '../services/clientes';
import { enteroPositivo } from '../utils/validacion';

const router = Router();
router.post('/', async (req, res) => { res.status(201).json(await servicio.registrarCliente(req.body)); });
router.get('/', async (req, res) => { res.json(await servicio.listarClientes(req.query)); });
router.get('/:id', async (req, res) => {
  res.json(await servicio.obtenerCliente(enteroPositivo(req.params.id, 'id')));
});
router.patch('/:id', async (req, res) => {
  res.json(await servicio.actualizarCliente(enteroPositivo(req.params.id, 'id'), req.body));
});
router.delete('/:id', async (req, res) => {
  await servicio.desactivarCliente(enteroPositivo(req.params.id, 'id'));
  res.sendStatus(204);
});
export default router;
