import type { Categoria } from './producto';
import type { ClienteReplicado, DetalleReplicado, PagoReplicado, PedidoReplicado } from './sincronizacion';

export interface ProductoEnOrden extends Omit<DetalleReplicado, 'pedido_id'> {
  nombre: string;
  descripcion: string;
  precio_actual: number;
  existencias: number;
  activo: boolean;
  fecha_creacion: string;
  categoria: Categoria;
}

export interface OrdenConsolidada extends Omit<PedidoReplicado, 'cliente_id'> {
  cliente: ClienteReplicado;
  productos: ProductoEnOrden[];
  pagos: PagoReplicado[];
}
