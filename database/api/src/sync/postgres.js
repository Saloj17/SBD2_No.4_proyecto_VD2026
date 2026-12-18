const { pg } = require('../db');

// Fechas como texto ISO local (sin zona horaria) y NUMERIC como float8:
// así llegan a Node como string y number, listos para MongoDB y Neo4j.
const FECHA = (col) => `to_char(${col}, 'YYYY-MM-DD"T"HH24:MI:SS')`;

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

// Lee todas las entidades dentro de una sola transacción REPEATABLE READ,
// para que las seis consultas vean la misma "foto" de la base de datos.
async function leerPostgres() {
  const cliente = await pg.connect();
  try {
    await cliente.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const datos = {};
    for (const [nombre, sql] of Object.entries(consultas)) {
      datos[nombre] = (await cliente.query(sql)).rows;
    }
    await cliente.query('COMMIT');
    return datos;
  } catch (e) {
    await cliente.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    cliente.release();
  }
}

module.exports = { leerPostgres };
