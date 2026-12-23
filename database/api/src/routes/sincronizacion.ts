import { Router } from 'express';
import { sincronizar } from '../services/sincronizacion';

const router = Router();
router.post('/', async (_req, res) => {
  const { estadoHttp, resultado } = await sincronizar();
  res.status(estadoHttp).json(resultado);
});
export default router;
