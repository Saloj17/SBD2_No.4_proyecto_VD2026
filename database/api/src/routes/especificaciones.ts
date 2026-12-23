import { Router } from 'express';
import { listarEspecificaciones, variantesPorColor } from '../services/especificaciones';

const router = Router();
router.get('/', async (req, res) => {
  res.json(await listarEspecificaciones(req.query));
});
router.get('/variantes/colores', async (_req, res) => {
  res.json(await variantesPorColor());
});
export default router;
