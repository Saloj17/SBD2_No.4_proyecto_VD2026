import { leerPostgres } from '../sincronizacion/postgres';
import { sincronizarNeo4j } from '../sincronizacion/neo4j';
import type { ResultadoSincronizacion } from '../models/sincronizacion';
import { ErrorHttp, mensajeError } from '../utils/errores';

let sincronizando = false;

export async function sincronizar() {
  if (sincronizando) throw new ErrorHttp(409, 'Ya existe una sincronización en curso');
  sincronizando = true;
  const inicio = Date.now();
  try {
    let datos;
    try {
      datos = await leerPostgres();
    } catch (error) {
      console.error('PostgreSQL:', mensajeError(error));
      return {
        estadoHttp: 500,
        resultado: {
          postgres: { estado: 'ERROR', error: mensajeError(error) },
          neo4j: { estado: 'OMITIDO' },
          duracion_ms: Date.now() - inicio,
        },
      };
    }
    const resultado: ResultadoSincronizacion = {
      postgres: {
        estado: 'OK',
        registros: Object.fromEntries(Object.entries(datos).map(([k, v]) => [k, v.length])),
      },
    };
    const t = Date.now();
    try {
      resultado.neo4j = { estado: 'OK', ...(await sincronizarNeo4j(datos)), ms: Date.now() - t };
    } catch (error) {
      console.error('Neo4j:', mensajeError(error));
      resultado.neo4j = { estado: 'ERROR', error: mensajeError(error), ms: Date.now() - t };
    }
    resultado.duracion_ms = Date.now() - inicio;
    return { resultado, estadoHttp: resultado.neo4j.estado === 'OK' ? 200 : 502 };
  } finally {
    sincronizando = false;
  }
}
