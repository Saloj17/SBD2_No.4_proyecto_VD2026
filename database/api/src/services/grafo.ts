import fs from 'node:fs';
import path from 'node:path';
import neo4j from 'neo4j-driver';
import { grafo } from '../db';
import { ErrorHttp } from '../utils/errores';

// Reutiliza las consultas nombradas del integrante de Neo4j.
const archivo = path.join(__dirname, '../../../neo4j/consultas.cypher');
const consultas: Record<string, string> = {};
for (const [, nombre, cypher] of fs.readFileSync(archivo, 'utf8')
  .matchAll(/^\/\/ @(\w+).*\r?\n([\s\S]*?);[ \t]*\r?$/gm)) {
  // Limita las consultas del archivo original a los nodos administrados por el proyecto.
  consultas[nombre] = cypher.replace(/:(Cliente|Categoria|Producto|Pedido|Pago)\b/g, ':$1:SBD2');
}

async function ejecutar(cypher: string, params: Record<string, unknown> = {}) {
  const { records } = await grafo.executeQuery(cypher, params, { routing: 'READ' });
  return records.map(record => record.toObject() as Record<string, unknown>);
}

async function consultarCliente(nombre: string, id: number, limite?: number) {
  const params: Record<string, unknown> = { cliente_id: neo4j.int(id) };
  if (limite !== undefined) params.limite = neo4j.int(limite);
  const filas = await ejecutar(consultas[nombre], params);
  if (!filas.length) {
    const existe = await ejecutar('MATCH (c:Cliente:SBD2 {cliente_id: $id}) RETURN c.cliente_id AS id', { id: neo4j.int(id) });
    if (!existe.length) {
      throw new ErrorHttp(404, 'Cliente no encontrado en el grafo (¿falta POST /sincronizacion?)');
    }
  }
  return filas;
}

export async function pedidosCliente(id: number) {
  const pedidos = await consultarCliente('pedidosCliente', id);
  return { cliente_id: id, total_pedidos: pedidos.length, pedidos };
}
export const topProductos = (limite: number) => ejecutar(consultas.topProductos, { limite: neo4j.int(limite) });
export const topCategorias = (limite: number) => ejecutar(consultas.topCategorias, { limite: neo4j.int(limite) });
export const clientesSimilares = (id: number, limite: number) => consultarCliente('clientesSimilares', id, limite);
export const recomendaciones = (id: number, limite: number) => consultarCliente('recomendaciones', id, limite);

export async function pedidosConPagos(id: number) {
  const filas = await consultarCliente('pedidosConPagos', id);
  if (!filas.length) return { cliente_id: id, pedidos: [] };
  const { cliente_id, cliente } = filas[0];
  const pedidos = filas.map(({ cliente_id: _, cliente: __, ...pedido }) => pedido);
  return { cliente_id, cliente, total_pedidos: pedidos.length, pedidos };
}
