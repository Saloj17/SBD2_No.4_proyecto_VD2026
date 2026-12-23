import type { Cliente } from './cliente';
import type { Categoria, Producto } from './producto';
import type { DetallePedido, Pedido } from './pedido';
import type { Pago } from './pago';

// La instantánea usa fechas ISO locales y números para las proyecciones documentales y del grafo.
export type ClienteReplicado = Omit<Cliente, 'fecha_registro'> & { fecha_registro: string };
export type ProductoReplicado = Omit<Producto, 'precio' | 'fecha_creacion'> & {
  precio: number;
  fecha_creacion: string;
};
export type PedidoReplicado = Omit<Pedido, 'total' | 'fecha_pedido'> & {
  total: number;
  fecha_pedido: string;
};
export type DetalleReplicado = Omit<DetallePedido, 'precio_unitario' | 'subtotal'> & {
  precio_unitario: number;
  subtotal: number;
};
export type PagoReplicado = Omit<Pago, 'monto' | 'fecha_pago'> & {
  monto: number;
  fecha_pago: string;
};

export interface DatosSincronizacion {
  categorias: Categoria[];
  clientes: ClienteReplicado[];
  productos: ProductoReplicado[];
  pedidos: PedidoReplicado[];
  detalles: DetalleReplicado[];
  pagos: PagoReplicado[];
}

export type ResultadoMotor = { estado: 'OK' | 'ERROR' | 'OMITIDO'; [clave: string]: unknown };
export interface ResultadoSincronizacion {
  postgres: ResultadoMotor;
  mongodb?: ResultadoMotor;
  neo4j?: ResultadoMotor;
  duracion_ms?: number;
}
