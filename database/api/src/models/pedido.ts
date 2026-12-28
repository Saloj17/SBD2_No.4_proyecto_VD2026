export const estadosPedido = [
  'PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO',
] as const;
export type EstadoPedido = typeof estadosPedido[number];

export interface Pedido {
  pedido_id: number;
  cliente_id: number;
  fecha_pedido: Date;
  estado: EstadoPedido;
  total: string;
}

export interface DetallePedido {
  detalle_id: number;
  pedido_id: number;
  producto_id: number;
  cantidad: number;
  precio_unitario: string;
  subtotal: string;
}

export interface DetalleNuevo {
  producto_id: number;
  cantidad: number;
}
