import { pg } from '../db';
import type { Producto } from '../models/producto';
import { ErrorHttp, mensajeError } from '../utils/errores';
import { booleano, dinero, enteroNoNegativo, enteroPositivo, objeto, paginacion, texto } from '../utils/validacion';
import { datosEspecificacionesValidos, guardarEspecificaciones } from './especificaciones';

export async function registrarProducto(cuerpo: unknown) {
  const b = objeto(cuerpo);
  const categoria_id = enteroPositivo(b.categoria_id, 'categoria_id');
  const nombre = texto(b.nombre, 'nombre', 150);
  const descripcion = b.descripcion === undefined ? '' : texto(b.descripcion, 'descripcion', Infinity, true);
  const precio = dinero(b.precio, 'precio');
  const existencias = b.existencias === undefined ? 0 : enteroNoNegativo(b.existencias, 'existencias');

  // PostgreSQL genera el ID. Si falla, MongoDB no recibe ninguna escritura.
  const { rows: [producto] } = await pg.query<Producto>(
    `INSERT INTO productos (categoria_id, nombre, descripcion, precio, existencias)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [categoria_id, nombre, descripcion, precio, existencias],
  );

  const pendiente = {
    producto,
    aviso: 'Falta registrar especificaciones y variantes',
    reintentar: `PUT /productos/${producto.producto_id}/especificaciones`,
  };
  if (!datosEspecificacionesValidos(b)) return pendiente;
  try {
    await guardarEspecificaciones(producto.producto_id, b);
    return { producto, especificaciones: b.especificaciones, variantes: b.variantes };
  } catch (error) {
    console.error('MongoDB:', mensajeError(error));
    return pendiente;
  }
}

export async function listarProductos(query: Record<string, unknown>) {
  const { limite, offset } = paginacion(query);
  const { rows } = await pg.query<Producto>(
    'SELECT * FROM productos ORDER BY producto_id LIMIT $1 OFFSET $2', [limite, offset],
  );
  return rows;
}

export async function obtenerProducto(id: number) {
  const { rows: [producto] } = await pg.query<Producto>('SELECT * FROM productos WHERE producto_id = $1', [id]);
  if (!producto) throw new ErrorHttp(404, 'Producto no encontrado');
  return producto;
}

export async function actualizarProducto(id: number, cuerpo: unknown) {
  const b = objeto(cuerpo);
  const valores = [
    b.categoria_id === undefined ? null : enteroPositivo(b.categoria_id, 'categoria_id'),
    b.nombre === undefined ? null : texto(b.nombre, 'nombre', 150),
    b.descripcion === undefined ? null : texto(b.descripcion, 'descripcion', Infinity, true),
    b.precio === undefined ? null : dinero(b.precio, 'precio'),
    b.existencias === undefined ? null : enteroNoNegativo(b.existencias, 'existencias'),
    b.activo === undefined ? null : booleano(b.activo, 'activo'),
  ];
  if (valores.every(valor => valor === null)) throw new ErrorHttp(400, 'Envíe al menos un campo de producto');
  const { rows: [producto] } = await pg.query<Producto>(
    `UPDATE productos SET categoria_id = COALESCE($2, categoria_id), nombre = COALESCE($3, nombre),
       descripcion = COALESCE($4, descripcion), precio = COALESCE($5, precio),
       existencias = COALESCE($6, existencias), activo = COALESCE($7, activo)
     WHERE producto_id = $1 RETURNING *`, [id, ...valores],
  );
  if (!producto) throw new ErrorHttp(404, 'Producto no encontrado');
  return producto;
}

export async function desactivarProducto(id: number) {
  const { rowCount } = await pg.query('UPDATE productos SET activo = false WHERE producto_id = $1', [id]);
  if (!rowCount) throw new ErrorHttp(404, 'Producto no encontrado');
}
