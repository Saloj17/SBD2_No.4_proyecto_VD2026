import { pg, transaccion } from '../db';
import type { Cliente } from '../models/cliente';
import { estadosPedido, type DetalleNuevo, type DetallePedido, type EstadoPedido, type Pedido } from '../models/pedido';
import type { Producto } from '../models/producto';
import type { Pago } from '../models/pago';
import { ErrorHttp } from '../utils/errores';
import { enteroPositivo, objeto, opcion, paginacion } from '../utils/validacion';

export async function registrarPedido(cuerpo: unknown) {
  const b = objeto(cuerpo);
  const cliente_id = enteroPositivo(b.cliente_id, 'cliente_id');
  if (!Array.isArray(b.detalles) || b.detalles.length === 0) {
    throw new ErrorHttp(400, 'El pedido debe incluir al menos un detalle');
  }
  const solicitados: DetalleNuevo[] = b.detalles.map(valor => {
    const detalle = objeto(valor);
    return {
      producto_id: enteroPositivo(detalle.producto_id, 'producto_id'),
      cantidad: enteroPositivo(detalle.cantidad, 'cantidad'),
    };
  });
  const ids = solicitados.map(detalle => detalle.producto_id);
  if (new Set(ids).size !== ids.length) throw new ErrorHttp(400, 'Cada producto debe aparecer una sola vez');

  return transaccion(async cliente => {
    const { rows: [comprador] } = await cliente.query<Cliente>(
      'SELECT * FROM clientes WHERE cliente_id = $1 FOR SHARE', [cliente_id],
    );
    if (!comprador) throw new ErrorHttp(404, 'Cliente no encontrado');
    if (comprador.estado !== 'ACTIVO') throw new ErrorHttp(409, 'El cliente está inactivo');

    // Bloqueamos los productos en orden estable para impedir ventas simultáneas sobre el mismo stock.
    const { rows: productos } = await cliente.query<Producto>(
      'SELECT * FROM productos WHERE producto_id = ANY($1::int[]) ORDER BY producto_id FOR UPDATE',
      [ids],
    );
    const porId = new Map(productos.map(producto => [producto.producto_id, producto]));
    for (const detalle of solicitados) {
      const producto = porId.get(detalle.producto_id);
      if (!producto) throw new ErrorHttp(404, 'Producto no encontrado: ' + detalle.producto_id);
      if (!producto.activo) throw new ErrorHttp(409, 'Producto inactivo: ' + detalle.producto_id);
      if (producto.existencias < detalle.cantidad) {
        throw new ErrorHttp(409, 'Existencias insuficientes para el producto ' + detalle.producto_id);
      }
    }

    const { rows: [pedido] } = await cliente.query<Pedido>(
      'INSERT INTO pedidos (cliente_id) VALUES ($1) RETURNING *', [cliente_id],
    );
    const detalles: DetallePedido[] = [];
    for (const detalle of solicitados) {
      // Tanto el precio de compra como el subtotal se calculan en PostgreSQL con NUMERIC.
      const { rows: [registrado] } = await cliente.query<DetallePedido>(
        `INSERT INTO detalles_pedido (pedido_id, producto_id, cantidad, precio_unitario, subtotal)
         SELECT $1, producto_id, $3::integer, precio, ROUND($3::integer * precio, 2)
         FROM productos WHERE producto_id = $2 RETURNING *`,
        [pedido.pedido_id, detalle.producto_id, detalle.cantidad],
      );
      detalles.push(registrado);
      await cliente.query('UPDATE productos SET existencias = existencias - $2 WHERE producto_id = $1',
        [detalle.producto_id, detalle.cantidad]);
    }
    const { rows: [completo] } = await cliente.query<Pedido>(
      `UPDATE pedidos SET total = (SELECT SUM(subtotal) FROM detalles_pedido WHERE pedido_id = $1)
       WHERE pedido_id = $1 RETURNING *`, [pedido.pedido_id],
    );
    return { ...completo, detalles };
  });
}

export async function listarPedidos(query: Record<string, unknown>) {
  const { limite, offset } = paginacion(query);
  const cliente = query.cliente_id === undefined ? null : enteroPositivo(query.cliente_id, 'cliente_id');
  const estado = query.estado === undefined ? null : opcion(query.estado, 'estado', estadosPedido);
  const { rows } = await pg.query<Pedido>(
    `SELECT * FROM pedidos WHERE ($1::integer IS NULL OR cliente_id = $1)
       AND ($2::varchar IS NULL OR estado = $2)
     ORDER BY pedido_id LIMIT $3 OFFSET $4`, [cliente, estado, limite, offset],
  );
  return rows;
}

export async function obtenerPedido(id: number) {
  const { rows: [pedido] } = await pg.query<Pedido>('SELECT * FROM pedidos WHERE pedido_id = $1', [id]);
  if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');
  const [detalles, pagos] = await Promise.all([
    pg.query<DetallePedido>('SELECT * FROM detalles_pedido WHERE pedido_id = $1 ORDER BY detalle_id', [id]),
    pg.query<Pago>('SELECT * FROM pagos WHERE pedido_id = $1 ORDER BY pago_id', [id]),
  ]);
  return { ...pedido, detalles: detalles.rows, pagos: pagos.rows };
}

const siguienteEstado: Partial<Record<EstadoPedido, EstadoPedido>> = {
  PENDIENTE: 'CONFIRMADO',
  CONFIRMADO: 'EN_PREPARACION',
  EN_PREPARACION: 'ENVIADO',
  ENVIADO: 'ENTREGADO',
};

export async function actualizarEstadoPedido(id: number, cuerpo: unknown) {
  const estado = opcion(objeto(cuerpo).estado, 'estado', estadosPedido);
  return transaccion(async cliente => {
    const { rows: [pedido] } = await cliente.query<Pedido>(
      'SELECT * FROM pedidos WHERE pedido_id = $1 FOR UPDATE', [id],
    );
    if (!pedido) throw new ErrorHttp(404, 'Pedido no encontrado');
    if (pedido.estado === estado) return pedido;
    if (siguienteEstado[pedido.estado] !== estado) {
      throw new ErrorHttp(409, 'Transición de estado de pedido no permitida');
    }
    const { rows: [actualizado] } = await cliente.query<Pedido>(
      'UPDATE pedidos SET estado = $2 WHERE pedido_id = $1 RETURNING *', [id, estado],
    );
    return actualizado;
  });
}
