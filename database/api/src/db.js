const { Pool } = require('pg');
const { MongoClient } = require('mongodb');
const env = process.env;

const pg = new Pool({
  host: env.POSTGRES_HOST || 'localhost',
  port: Number(env.POSTGRES_PORT || 5432),
  user: env.POSTGRES_USER || 'postgres',
  password: env.POSTGRES_PASSWORD || 'postgres123',
  database: env.POSTGRES_DB || 'ecommerce_db',
});
pg.on('error', (e) => console.error('PostgreSQL:', e.message));

const mongo = new MongoClient(
  env.MONGO_URI || 'mongodb://admin:admin123@localhost:27017/?authSource=admin',
  { serverSelectionTimeoutMS: 3000 },
);
const especificaciones = () =>
  mongo.db(env.MONGO_DB || 'ecommerce_mongo').collection('especificaciones_productos');

const neo4j = require('neo4j-driver');
const grafo = neo4j.driver(
  env.NEO4J_URI || 'bolt://localhost:7687',
  neo4j.auth.basic(env.NEO4J_USER || 'neo4j', env.NEO4J_PASSWORD || 'neo4j1234'),
  { disableLosslessIntegers: true },
);

module.exports = { pg, especificaciones, grafo };
