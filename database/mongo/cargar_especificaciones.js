const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { MongoClient } = require('mongodb');

const URI = process.env.MONGO_URI ||
  'mongodb://admin:admin123@localhost:27017/?authSource=admin';
const DB = process.env.MONGO_DB || 'ecommerce_mongo';
const CSV = process.env.CSV_PATH || path.join(__dirname, '../../',
  'Archivos de carga Masiva para el Proyecto-20261216',
  'especificaciones_productos_mongodb.csv');

async function main() {
  // Cada fila trae dos columnas con JSON en texto
  const filas = parse(fs.readFileSync(CSV, 'utf8'), { columns: true, bom: true, skip_empty_lines: true });
  const operaciones = filas.map((f) => ({
    updateOne: {
      filter: { producto_id: Number(f.producto_id) },
      update: { $set: {
        especificaciones: JSON.parse(f.especificaciones_json),
        variantes: JSON.parse(f.variantes_json),
      } },
      upsert: true, // si no existe lo inserta y si existe lo actualiza
    },
  }));

  const client = new MongoClient(URI);
  try {
    await client.connect();
    const coleccion = client.db(DB).collection('especificaciones_productos');
    await coleccion.createIndex({ producto_id: 1 }, { unique: true });
    const r = await coleccion.bulkWrite(operaciones);
    console.log(`Filas: ${filas.length} | insertados: ${r.upsertedCount} | actualizados: ${r.modifiedCount}`);
    console.log(`Documentos en la colección: ${await coleccion.countDocuments()}`);
  } finally {
    await client.close();
  }
}

main().catch((e) => { console.error('Error en la carga:', e.message); process.exit(1); });