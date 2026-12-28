import { randomUUID } from 'node:crypto';
import { mongoDb } from '../db';
import type { OrdenConsolidada } from '../models/orden-consolidada';
import type { DatosSincronizacion } from '../models/sincronizacion';
import { mensajeError } from '../utils/errores';

function construirOrdenes(datos: DatosSincronizacion): OrdenConsolidada[] {
  const clientes = new Map(datos.clientes.map(cliente => [cliente.cliente_id, cliente]));
  const productos = new Map(datos.productos.map(producto => [producto.producto_id, producto]));
  const categorias = new Map(datos.categorias.map(categoria => [categoria.categoria_id, categoria]));
  const ordenes = new Map<number, OrdenConsolidada>();

  for (const pedido of datos.pedidos) {
    const cliente = clientes.get(pedido.cliente_id);
    if (!cliente) throw new Error('Cliente inexistente en la instantánea: ' + pedido.cliente_id);
    ordenes.set(pedido.pedido_id, {
      pedido_id: pedido.pedido_id,
      fecha_pedido: pedido.fecha_pedido,
      estado: pedido.estado,
      total: pedido.total,
      cliente,
      productos: [],
      pagos: [],
    });
  }

  for (const detalle of datos.detalles) {
    const orden = ordenes.get(detalle.pedido_id);
    const producto = productos.get(detalle.producto_id);
    if (!orden || !producto) throw new Error('Detalle sin pedido o producto: ' + detalle.detalle_id);
    const categoria = categorias.get(producto.categoria_id);
    if (!categoria) throw new Error('Categoría inexistente: ' + producto.categoria_id);
    orden.productos.push({
      detalle_id: detalle.detalle_id,
      producto_id: detalle.producto_id,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precio_actual: producto.precio,
      existencias: producto.existencias,
      activo: producto.activo,
      fecha_creacion: producto.fecha_creacion,
      categoria,
      cantidad: detalle.cantidad,
      precio_unitario: detalle.precio_unitario,
      subtotal: detalle.subtotal,
    });
  }

  for (const pago of datos.pagos) {
    const orden = ordenes.get(pago.pedido_id);
    if (!orden) throw new Error('Pago sin pedido: ' + pago.pago_id);
    orden.pagos.push(pago);
  }
  return [...ordenes.values()];
}

export async function sincronizarMongo(datos: DatosSincronizacion) {
  const documentos = construirOrdenes(datos);
  const nombre = 'ordenes_consolidadas_temporal_' + randomUUID().replace(/-/g, '');
  const temporal = await mongoDb.createCollection<OrdenConsolidada>(nombre);
  try {
    await temporal.createIndex({ pedido_id: 1 }, { unique: true });
    const lote = 1000;
    for (let i = 0; i < documentos.length; i += lote) {
      await temporal.insertMany(documentos.slice(i, i + lote));
    }
    const registros = await temporal.countDocuments();
    if (registros !== documentos.length) throw new Error('Conteo incorrecto de órdenes consolidadas');
    // Sustituye únicamente la colección derivada después de completar la nueva representación.
    await temporal.rename('ordenes_consolidadas', { dropTarget: true });
    return { registros };
  } catch (error) {
    // Si la preparación falla, la colección publicada permanece intacta.
    await temporal.drop().catch(fallo => console.error('Colección temporal MongoDB:', mensajeError(fallo)));
    throw error;
  }
}
