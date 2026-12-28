import { ErrorHttp } from './errores';

export const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  valor !== null && typeof valor === 'object' && !Array.isArray(valor);

export function objeto(valor: unknown): Record<string, unknown> {
  if (!esObjeto(valor)) throw new ErrorHttp(400, 'Se requiere un objeto JSON');
  return valor;
}

function entero(valor: unknown, campo: string, minimo: number): number {
  const numero = typeof valor === 'number' || (typeof valor === 'string' && /^\d+$/.test(valor))
    ? Number(valor) : NaN;
  if (!Number.isInteger(numero) || numero < minimo || numero > 2147483647) {
    throw new ErrorHttp(400, campo + ' debe ser un entero válido');
  }
  return numero;
}

export const enteroPositivo = (valor: unknown, campo: string) => entero(valor, campo, 1);
export const enteroNoNegativo = (valor: unknown, campo: string) => entero(valor, campo, 0);

export function texto(valor: unknown, campo: string, maximo = Infinity, admiteVacio = false): string {
  if (typeof valor !== 'string' || valor.length > maximo || (!admiteVacio && !valor.trim())) {
    throw new ErrorHttp(400, campo + ' debe ser un texto válido');
  }
  return valor.trim();
}

export function dinero(valor: unknown, campo: string): string {
  const cadena = typeof valor === 'string' || typeof valor === 'number' ? String(valor) : '';
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(cadena) || Number(cadena) <= 0) {
    throw new ErrorHttp(400, campo + ' debe ser positivo y tener como máximo dos decimales');
  }
  return cadena;
}

export function booleano(valor: unknown, campo: string): boolean {
  if (typeof valor !== 'boolean') throw new ErrorHttp(400, campo + ' debe ser booleano');
  return valor;
}

export function opcion<T extends string>(valor: unknown, campo: string, opciones: readonly T[]): T {
  if (typeof valor !== 'string' || !opciones.includes(valor as T)) {
    throw new ErrorHttp(400, campo + ' debe ser uno de: ' + opciones.join(', '));
  }
  return valor as T;
}

export function limite(valor: unknown, defecto = 20): number {
  return valor === undefined ? defecto : Math.min(enteroPositivo(valor, 'limite'), 100);
}

export function paginacion(query: Record<string, unknown>) {
  const cantidad = limite(query.limite);
  const pagina = query.pagina === undefined ? 1 : enteroPositivo(query.pagina, 'pagina');
  return { limite: cantidad, offset: (pagina - 1) * cantidad };
}
