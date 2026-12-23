import { Router } from 'express';
import * as servicio from '../services/grafo';
import { enteroPositivo, limite } from '../utils/validacion';

const router = Router();
router.get('/clientes/:id/pedidos', async (req, res) => {
  res.json(await servicio.pedidosCliente(enteroPositivo(req.params.id, 'id')));
});
router.get('/productos/mas-vendidos', async (req, res) => {
  res.json(await servicio.topProductos(limite(req.query.limite, 10)));
});
router.get('/categorias/movimiento', async (req, res) => {
  res.json(await servicio.topCategorias(limite(req.query.limite, 12)));
});
router.get('/clientes/:id/similares', async (req, res) => {
  res.json(await servicio.clientesSimilares(enteroPositivo(req.params.id, 'id'), limite(req.query.limite, 10)));
});
router.get('/clientes/:id/recomendaciones', async (req, res) => {
  res.json(await servicio.recomendaciones(enteroPositivo(req.params.id, 'id'), limite(req.query.limite, 10)));
});
router.get('/clientes/:id/pedidos-pagos', async (req, res) => {
  res.json(await servicio.pedidosConPagos(enteroPositivo(req.params.id, 'id')));
});
export default router;
