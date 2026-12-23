import type { Filter } from 'mongodb';
import { especificaciones, pg } from '../db';
import type { DatosEspecificacion, Especificacion } from '../models/especificacion';
import { ErrorHttp } from '../utils/errores';
import { enteroNoNegativo, esObjeto, objeto, paginacion, texto } from '../utils/validacion';

export function datosEspecificacionesValidos(valor: unknown): valor is DatosEspecificacion {
  return esObjeto(valor) && esObjeto(valor.especificaciones)
    && Array.isArray(valor.variantes) && valor.variantes.every(esObjeto);
}

export async function guardarEspecificaciones(producto_id: number, datos: DatosEspecificacion) {
  const coleccion = especificaciones();
  // También garantiza la unicidad en volúmenes inicializados antes de montar init.js.
  await coleccion.createIndex({ producto_id: 1 }, { unique: true });
  await coleccion.updateOne(
    { producto_id },
    { $set: { especificaciones: datos.especificaciones, variantes: datos.variantes } },
    { upsert: true },
  );
}

export async function obtenerEspecificaciones(producto_id: number) {
  const documento = await especificaciones().findOne({ producto_id }, { projection: { _id: 0 } });
  if (!documento) throw new ErrorHttp(404, 'El producto no tiene especificaciones');
  return documento;
}

export async function completarEspecificaciones(producto_id: number, cuerpo: unknown) {
  if (!datosEspecificacionesValidos(cuerpo)) {
    throw new ErrorHttp(400, 'Envíe especificaciones y variantes');
  }
  const { rowCount } = await pg.query('SELECT producto_id FROM productos WHERE producto_id = $1', [producto_id]);
  if (!rowCount) throw new ErrorHttp(404, 'Producto no encontrado en PostgreSQL');
  await guardarEspecificaciones(producto_id, cuerpo);
  return { producto_id, especificaciones: cuerpo.especificaciones, variantes: cuerpo.variantes };
}

export async function listarEspecificaciones(query: Record<string, unknown>) {
  const filtro: Filter<Especificacion> = {};
  const { limite, offset } = paginacion(query);
  if (query.garantia_meses !== undefined) {
    filtro['especificaciones.garantia_meses'] = enteroNoNegativo(query.garantia_meses, 'garantia_meses');
  }
  if (query.conectividad !== undefined) {
    filtro['especificaciones.conectividad'] = texto(query.conectividad, 'conectividad', 100);
  }
  if (query.color !== undefined) {
    filtro.variantes = { $elemMatch: { color: texto(query.color, 'color', 100) } };
  }
  const proyeccion = query.color === undefined
    ? { _id: 0 }
    : { _id: 0, producto_id: 1, 'variantes.$': 1 };
  return especificaciones().find(filtro, { projection: proyeccion })
    .sort({ producto_id: 1 }).skip(offset).limit(limite).toArray();
}

export async function variantesPorColor() {
  return especificaciones().aggregate([
    { $unwind: '$variantes' },
    { $group: { _id: '$variantes.color', total: { $sum: 1 } } },
    { $sort: { total: -1, _id: 1 } },
  ]).toArray();
}
