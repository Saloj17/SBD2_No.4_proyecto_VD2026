import { pg } from '../db';
import type { Categoria } from '../models/producto';
import type { ClienteReplicado, DatosSincronizacion, DetalleReplicado, PagoReplicado, PedidoReplicado, ProductoReplicado } from '../models/sincronizacion';

// Se conserva la representación original: fechas locales ISO y valores NUMERIC como números.
const FECHA = (col: string) => `to_char(${col}, 'YYYY-MM-DD"T"HH24:MI:SS')`;
const consultas = {
  categorias: 'SELECT categoria_id, nombre, descripcion, activa FROM categorias ORDER BY categoria_id',
  clientes: `SELECT cliente_id, nombres, apellidos, correo, telefono,
                    ${FECHA('fecha_registro')} AS fecha_registro, estado
             FROM clientes ORDER BY cliente_id`,
  productos: `SELECT producto_id, categoria_id, nombre, descripcion, precio::float8 AS precio,
                     existencias, activo, ${FECHA('fecha_creacion')} AS fecha_creacion
              FROM productos ORDER BY producto_id`,
  pedidos: `SELECT pedido_id, cliente_id, ${FECHA('fecha_pedido')} AS fecha_pedido, estado,
                   total::float8 AS total
            FROM pedidos ORDER BY pedido_id`,
  detalles: `SELECT detalle_id, pedido_id, producto_id, cantidad,
                    precio_unitario::float8 AS precio_unitario, subtotal::float8 AS subtotal
             FROM detalles_pedido ORDER BY detalle_id`,
  pagos: `SELECT pago_id, pedido_id, ${FECHA('fecha_pago')} AS fecha_pago, metodo_pago,
                 monto::float8 AS monto, estado, referencia
          FROM pagos ORDER BY pago_id`,
};

export async function leerPostgres(): Promise<DatosSincronizacion> {
  const cliente = await pg.connect();
  try {
    // Las seis consultas comparten una misma instantánea de las entidades.
    await cliente.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const datos: DatosSincronizacion = {
      categorias: (await cliente.query<Categoria>(consultas.categorias)).rows,
      clientes: (await cliente.query<ClienteReplicado>(consultas.clientes)).rows,
      productos: (await cliente.query<ProductoReplicado>(consultas.productos)).rows,
      pedidos: (await cliente.query<PedidoReplicado>(consultas.pedidos)).rows,
      detalles: (await cliente.query<DetalleReplicado>(consultas.detalles)).rows,
      pagos: (await cliente.query<PagoReplicado>(consultas.pagos)).rows,
    };
    await cliente.query('COMMIT');
    return datos;
  } catch (error) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    cliente.release();
  }
}
