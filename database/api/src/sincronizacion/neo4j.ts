import fs from 'node:fs';
import path from 'node:path';
import { grafo } from '../db';
import type { DatosSincronizacion } from '../models/sincronizacion';

const archivo = path.join(__dirname, '../../../neo4j/01_constraints.cypher');
const RESTRICCIONES = fs.readFileSync(archivo, 'utf8').split(';').map(s => s.trim()).filter(Boolean);

// Los nodos con la etiqueta SBD2 pertenecen a la sincronización de este proyecto.
// Se comprueban las relaciones externas antes de eliminar cualquier nodo.
const RELACIONES_EXTERNAS = `
  MATCH (n:SBD2)-[r]-(m)
  WHERE NOT m:SBD2 OR NOT type(r) IN ['REALIZA','CONTIENE','PERTENECE_A','TIENE_PAGO']
  RETURN count(r) AS total`;

const PASOS: { nombre: keyof DatosSincronizacion; cypher: string }[] = [
  {
    nombre: 'categorias',
    cypher: `
      UNWIND $filas AS f
      MERGE (c:Categoria:SBD2 {categoria_id: toInteger(f.categoria_id)})
      SET c.nombre = f.nombre, c.descripcion = f.descripcion, c.activa = f.activa`,
  },
  {
    nombre: 'productos',
    cypher: `
      UNWIND $filas AS f
      MATCH (cat:Categoria:SBD2 {categoria_id: toInteger(f.categoria_id)})
      MERGE (p:Producto:SBD2 {producto_id: toInteger(f.producto_id)})
      SET p.nombre = f.nombre, p.descripcion = f.descripcion, p.precio = toFloat(f.precio),
          p.existencias = toInteger(f.existencias), p.activo = f.activo,
          p.fecha_creacion = localdatetime(f.fecha_creacion)
      MERGE (p)-[:PERTENECE_A]->(cat)`,
  },
  {
    nombre: 'clientes',
    cypher: `
      UNWIND $filas AS f
      MERGE (c:Cliente:SBD2 {cliente_id: toInteger(f.cliente_id)})
      SET c.nombres = f.nombres, c.apellidos = f.apellidos, c.correo = f.correo,
          c.telefono = f.telefono, c.fecha_registro = localdatetime(f.fecha_registro), c.estado = f.estado`,
  },
  {
    nombre: 'pedidos',
    cypher: `
      UNWIND $filas AS f
      MATCH (c:Cliente:SBD2 {cliente_id: toInteger(f.cliente_id)})
      MERGE (p:Pedido:SBD2 {pedido_id: toInteger(f.pedido_id)})
      SET p.fecha = localdatetime(f.fecha_pedido), p.estado = f.estado, p.total = toFloat(f.total)
      MERGE (c)-[:REALIZA]->(p)`,
  },
  {
    nombre: 'detalles',
    cypher: `
      UNWIND $filas AS f
      MATCH (pe:Pedido:SBD2 {pedido_id: toInteger(f.pedido_id)})
      MATCH (pr:Producto:SBD2 {producto_id: toInteger(f.producto_id)})
      MERGE (pe)-[r:CONTIENE]->(pr)
      SET r.cantidad = toInteger(f.cantidad), r.precio_unitario = toFloat(f.precio_unitario),
          r.detalle_id = toInteger(f.detalle_id), r.subtotal = toFloat(f.subtotal)`,
  },
  {
    nombre: 'pagos',
    cypher: `
      UNWIND $filas AS f
      MATCH (pe:Pedido:SBD2 {pedido_id: toInteger(f.pedido_id)})
      MERGE (pa:Pago:SBD2 {pago_id: toInteger(f.pago_id)})
      SET pa.fecha = localdatetime(f.fecha_pago), pa.metodo_pago = f.metodo_pago,
          pa.monto = toFloat(f.monto), pa.estado = f.estado, pa.referencia = f.referencia
      MERGE (pe)-[:TIENE_PAGO]->(pa)`,
  },
];

const TAM_LOTE = 2000;

export async function sincronizarNeo4j(datos: DatosSincronizacion) {
  const sesion = grafo.session();
  try {
    for (const restriccion of RESTRICCIONES) await sesion.run(restriccion);
    return await sesion.executeWrite(async tx => {
      const externas = await tx.run(RELACIONES_EXTERNAS);
      if (Number(externas.records[0].get('total')) > 0) {
        throw new Error('El grafo del proyecto contiene relaciones externas; no se reconstruyó');
      }

      // Borrado y reconstrucción se confirman juntos; no se eliminan nodos sin la etiqueta SBD2.
      await tx.run('MATCH (n:SBD2) DETACH DELETE n');
      for (const { nombre, cypher } of PASOS) {
        const filas = datos[nombre];
        for (let i = 0; i < filas.length; i += TAM_LOTE) {
          await tx.run(cypher, { filas: filas.slice(i, i + TAM_LOTE) });
        }
      }
      const nodos = await tx.run(
        `MATCH (n:SBD2) UNWIND [etiqueta IN labels(n) WHERE etiqueta <> 'SBD2'] AS etiqueta
         RETURN etiqueta, count(*) AS total ORDER BY etiqueta`);
      const relaciones = await tx.run(
        'MATCH (:SBD2)-[r]->(:SBD2) RETURN type(r) AS tipo, count(*) AS total ORDER BY tipo');
      const conteoNodos = Object.fromEntries(nodos.records.map(r => [r.get('etiqueta'), Number(r.get('total'))]));
      const conteoRelaciones = Object.fromEntries(relaciones.records.map(r => [r.get('tipo'), Number(r.get('total'))]));
      const nodosEsperados = {
        Categoria: datos.categorias.length, Cliente: datos.clientes.length, Producto: datos.productos.length,
        Pedido: datos.pedidos.length, Pago: datos.pagos.length,
      };
      const relacionesEsperadas = {
        REALIZA: datos.pedidos.length, CONTIENE: datos.detalles.length,
        PERTENECE_A: datos.productos.length, TIENE_PAGO: datos.pagos.length,
      };
      for (const [etiqueta, cantidad] of Object.entries(nodosEsperados)) {
        if ((conteoNodos[etiqueta] ?? 0) !== cantidad) throw new Error('Conteo incorrecto de nodos: ' + etiqueta);
      }
      for (const [tipo, cantidad] of Object.entries(relacionesEsperadas)) {
        if ((conteoRelaciones[tipo] ?? 0) !== cantidad) throw new Error('Conteo incorrecto de relaciones: ' + tipo);
      }
      return {
        nodos: { ...nodosEsperados, ...conteoNodos },
        relaciones: { ...relacionesEsperadas, ...conteoRelaciones },
      };
    });
  } finally {
    await sesion.close();
  }
}
