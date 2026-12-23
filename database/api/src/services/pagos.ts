import type { PoolClient } from 'pg';
import { pg, transaccion } from '../db';
import type { Pedido } from '../models/pedido';
import { estadosPago, metodosPago, type Pago } from '../models/pago';
import { ErrorHttp } from '../utils/errores';
import { dinero, enteroPositivo, objeto, opcion, paginacion, texto } from '../utils/validacion';

async function bloquearPedido(cliente: PoolClient, id: number) {
  const { rows: [pedido] } = await cliente.query<Pedido>(
    'SELECT * FROM pedidos WHERE pedido_id = $1 FOR UPDATE', [id],
  );
  if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');
  return pedido;
}

async function verificarMontoAprobado(cliente: PoolClient, pedido: Pedido, monto: string) {
  const { rows: [resultado] } = await cliente.query<{ permitido: boolean }>(
    `SELECT COALESCE(SUM(monto), 0) + $2::numeric <= $3::numeric AS permitido
     FROM pagos WHERE pedido_id = $1 AND estado = 'APROBADO'`,
    [pedido.pedido_id, monto, pedido.total],
  );
  if (!resultado.permitido) throw new ErrorHttp(409, 'Los pagos aprobados superarían el total del pedido');
}

export async function registrarPago(cuerpo: unknown) {
  const b = objeto(cuerpo);
  const pedido_id = enteroPositivo(b.pedido_id, 'pedido_id');
  const metodo = opcion(b.metodo_pago, 'metodo_pago', metodosPago);
  const monto = dinero(b.monto, 'monto');
  const estado = b.estado === undefined ? 'PENDIENTE' : opcion(b.estado, 'estado', estadosPago);
  const referencia = texto(b.referencia, 'referencia', 60);

  return transaccion(async cliente => {
    // Serializa los registros y aprobaciones de pagos que pertenecen al mismo pedido.
    const pedido = await bloquearPedido(cliente, pedido_id);
    if (pedido.estado === 'CANCELADO') throw new ErrorHttp(409, 'El pedido está cancelado');
    if (estado === 'APROBADO') await verificarMontoAprobado(cliente, pedido, monto);
    const { rows: [pago] } = await cliente.query<Pago>(
      `INSERT INTO pagos (pedido_id, metodo_pago, monto, estado, referencia)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [pedido_id, metodo, monto, estado, referencia],
    );
    return pago;
  });
}

export async function listarPagos(query: Record<string, unknown>) {
  const { limite, offset } = paginacion(query);
  const pedido = query.pedido_id === undefined ? null : enteroPositivo(query.pedido_id, 'pedido_id');
  const estado = query.estado === undefined ? null : opcion(query.estado, 'estado', estadosPago);
  const { rows } = await pg.query<Pago>(
    `SELECT * FROM pagos WHERE ($1::integer IS NULL OR pedido_id = $1)
       AND ($2::varchar IS NULL OR estado = $2)
     ORDER BY pago_id LIMIT $3 OFFSET $4`, [pedido, estado, limite, offset],
  );
  return rows;
}

export async function obtenerPago(id: number) {
  const { rows: [pago] } = await pg.query<Pago>('SELECT * FROM pagos WHERE pago_id = $1', [id]);
  if (!pago) throw new ErrorHttp(404, 'Pago no encontrado');
  return pago;
}

export async function actualizarEstadoPago(id: number, cuerpo: unknown) {
  const estado = opcion(objeto(cuerpo).estado, 'estado', estadosPago);
  return transaccion(async cliente => {
    const { rows: [referencia] } = await cliente.query<Pick<Pago, 'pedido_id'>>(
      'SELECT pedido_id FROM pagos WHERE pago_id = $1', [id],
    );
    if (!referencia) throw new ErrorHttp(404, 'Pago no encontrado');
    const pedido = await bloquearPedido(cliente, referencia.pedido_id);
    const { rows: [pago] } = await cliente.query<Pago>('SELECT * FROM pagos WHERE pago_id = $1 FOR UPDATE', [id]);
    if (!pago) throw new ErrorHttp(404, 'Pago no encontrado');
    if (pago.estado === estado) return pago;
    if (pago.estado !== 'PENDIENTE') throw new ErrorHttp(409, 'Solo se puede decidir un pago pendiente');
    if (estado === 'APROBADO') {
      if (pedido.estado === 'CANCELADO') throw new ErrorHttp(409, 'El pedido está cancelado');
      await verificarMontoAprobado(cliente, pedido, pago.monto);
    }
    const { rows: [actualizado] } = await cliente.query<Pago>(
      'UPDATE pagos SET estado = $2 WHERE pago_id = $1 RETURNING *', [id, estado],
    );
    return actualizado;
  });
}
