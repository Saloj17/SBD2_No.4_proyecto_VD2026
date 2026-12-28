import { Pool, type PoolClient } from 'pg';
import { MongoClient } from 'mongodb';
import neo4j from 'neo4j-driver';
import type { Especificacion } from './models/especificacion';
import type { OrdenConsolidada } from './models/orden-consolidada';

const env = process.env;

export const pg = new Pool({
  host: env.POSTGRES_HOST || 'localhost',
  port: Number(env.POSTGRES_PORT || 5432),
  user: env.POSTGRES_USER || 'postgres',
  password: env.POSTGRES_PASSWORD || 'postgres123',
  database: env.POSTGRES_DB || 'ecommerce_db',
  connectionTimeoutMillis: 5000,
});
pg.on('error', (error) => console.error('PostgreSQL:', error.message));

export async function transaccion<T>(trabajo: (cliente: PoolClient) => Promise<T>): Promise<T> {
  const cliente = await pg.connect();
  let descartar = false;
  try {
    await cliente.query('BEGIN');
    const resultado = await trabajo(cliente);
    await cliente.query('COMMIT');
    return resultado;
  } catch (error) {
    try {
      await cliente.query('ROLLBACK');
    } catch {
      descartar = true;
    }
    throw error;
  } finally {
    cliente.release(descartar);
  }
}

const usuarioMongo = encodeURIComponent(env.MONGO_USER || 'admin');
const claveMongo = encodeURIComponent(env.MONGO_PASSWORD || 'admin123');
const hostMongo = env.MONGO_HOST || 'localhost';
const puertoMongo = env.MONGO_PORT || '27017';
const uriMongo = env.MONGO_URI
  || `mongodb://${usuarioMongo}:${claveMongo}@${hostMongo}:${puertoMongo}/?authSource=admin`;

export const mongo = new MongoClient(uriMongo, { serverSelectionTimeoutMS: 3000 });
export const mongoDb = mongo.db(env.MONGO_DB || 'ecommerce_mongo');
export const especificaciones = () => mongoDb.collection<Especificacion>('especificaciones_productos');
export const ordenesConsolidadas = () => mongoDb.collection<OrdenConsolidada>('ordenes_consolidadas');

export const grafo = neo4j.driver(
  env.NEO4J_URI || 'bolt://localhost:7687',
  neo4j.auth.basic(env.NEO4J_USER || 'neo4j', env.NEO4J_PASSWORD || 'neo4j1234'),
  { disableLosslessIntegers: true },
);

export async function cerrarConexiones() {
  await Promise.allSettled([pg.end(), mongo.close(), grafo.close()]);
}
