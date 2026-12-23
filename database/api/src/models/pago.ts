export const metodosPago = ['TARJETA', 'TRANSFERENCIA', 'EFECTIVO', 'BILLETERA_DIGITAL'] as const;
export const estadosPago = ['PENDIENTE', 'APROBADO', 'RECHAZADO'] as const;
export type MetodoPago = typeof metodosPago[number];
export type EstadoPago = typeof estadosPago[number];

export interface Pago {
  pago_id: number;
  pedido_id: number;
  fecha_pago: Date;
  metodo_pago: MetodoPago;
  monto: string;
  estado: EstadoPago;
  referencia: string;
}
