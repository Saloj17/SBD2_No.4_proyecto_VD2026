import { Router } from 'express';
import * as servicio from '../services/productos';
import { completarEspecificaciones, obtenerEspecificaciones } from '../services/especificaciones';
import { enteroPositivo } from '../utils/validacion';

const router = Router();

router.post('/', async (req, res) => {
  res.status(201).json(await servicio.registrarProducto(req.body));
});
router.get('/', async (req, res) => {
  res.json(await servicio.listarProductos(req.query));
});
router.get('/:id', async (req, res) => {
  res.json(await servicio.obtenerProducto(enteroPositivo(req.params.id, 'id')));
});
router.patch('/:id', async (req, res) => {
  res.json(await servicio.actualizarProducto(enteroPositivo(req.params.id, 'id'), req.body));
});
router.delete('/:id', async (req, res) => {
  await servicio.desactivarProducto(enteroPositivo(req.params.id, 'id'));
  res.sendStatus(204);
});
router.put('/:id/especificaciones', async (req, res) => {
  res.json(await completarEspecificaciones(enteroPositivo(req.params.id, 'id'), req.body));
});
router.get('/:id/especificaciones', async (req, res) => {
  res.json(await obtenerEspecificaciones(enteroPositivo(req.params.id, 'id')));
});

export default router;
