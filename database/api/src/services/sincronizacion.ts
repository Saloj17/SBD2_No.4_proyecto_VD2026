import { leerPostgres } from '../sincronizacion/postgres';
import { sincronizarMongo } from '../sincronizacion/mongo';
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
          mongodb: { estado: 'OMITIDO' },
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
    const destinos = [
      { motor: 'mongodb' as const, ejecutar: sincronizarMongo },
      { motor: 'neo4j' as const, ejecutar: sincronizarNeo4j },
    ];
    let todoOk = true;
    for (const { motor, ejecutar } of destinos) {
      const t = Date.now();
      try {
        resultado[motor] = { estado: 'OK', ...(await ejecutar(datos)), ms: Date.now() - t };
      } catch (error) {
        console.error(motor + ':', mensajeError(error));
        resultado[motor] = { estado: 'ERROR', error: mensajeError(error), ms: Date.now() - t };
        todoOk = false;
      }
    }
    resultado.duracion_ms = Date.now() - inicio;
    return { resultado, estadoHttp: todoOk ? 200 : 502 };
  } finally {
    sincronizando = false;
  }
}
