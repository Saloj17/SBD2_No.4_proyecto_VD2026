import type { Filter } from 'mongodb';
import { ordenesConsolidadas } from '../db';
import type { OrdenConsolidada } from '../models/orden-consolidada';
import { estadosPedido } from '../models/pedido';
import { ErrorHttp } from '../utils/errores';
import { enteroPositivo, opcion, paginacion } from '../utils/validacion';

export async function listarOrdenes(query: Record<string, unknown>) {
  const filtro: Filter<OrdenConsolidada> = {};
  if (query.cliente_id !== undefined) filtro['cliente.cliente_id'] = enteroPositivo(query.cliente_id, 'cliente_id');
  if (query.estado !== undefined) filtro.estado = opcion(query.estado, 'estado', estadosPedido);
  const { limite, offset } = paginacion(query);
  return ordenesConsolidadas().find(filtro, { projection: { _id: 0 } })
    .sort({ pedido_id: 1 }).skip(offset).limit(limite).toArray();
}

export async function obtenerOrden(id: number) {
  const orden = await ordenesConsolidadas().findOne({ pedido_id: id }, { projection: { _id: 0 } });
  if (!orden) throw new ErrorHttp(404, 'Orden consolidada no encontrada (¿falta POST /sincronizacion?)');
  return orden;
}

export async function ordenesPorProducto(id: number, query: Record<string, unknown>) {
  const { limite, offset } = paginacion(query);
  return ordenesConsolidadas().find(
    { productos: { $elemMatch: { producto_id: id } } },
    { projection: { _id: 0 } },
  ).sort({ pedido_id: 1 }).skip(offset).limit(limite).toArray();
}

export async function resumenPagos() {
  return ordenesConsolidadas().aggregate([
    { $unwind: '$pagos' },
    { $group: {
      _id: { metodo_pago: '$pagos.metodo_pago', estado: '$pagos.estado' },
      cantidad: { $sum: 1 }, monto: { $sum: '$pagos.monto' },
    } },
    { $project: {
      _id: 0, metodo_pago: '$_id.metodo_pago', estado: '$_id.estado',
      cantidad: 1, monto: { $round: ['$monto', 2] },
    } },
    { $sort: { metodo_pago: 1, estado: 1 } },
  ]).toArray();
}
