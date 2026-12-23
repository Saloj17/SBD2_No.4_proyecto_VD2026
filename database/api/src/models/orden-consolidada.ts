import type { Categoria } from './producto';
import type { ClienteReplicado, DetalleReplicado, PagoReplicado, PedidoReplicado, ProductoReplicado } from './sincronizacion';

export interface ProductoEnOrden extends Omit<DetalleReplicado, 'pedido_id'> {
  nombre: string;
  precio_actual: number;
  existencias: number;
  activo: boolean;
  categoria: Pick<Categoria, 'categoria_id' | 'nombre'>;
}

export interface OrdenConsolidada extends Omit<PedidoReplicado, 'cliente_id'> {
  cliente: ClienteReplicado;
  productos: ProductoEnOrden[];
  pagos: PagoReplicado[];
}
