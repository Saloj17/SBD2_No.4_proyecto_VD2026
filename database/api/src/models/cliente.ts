export const estadosCliente = ['ACTIVO', 'INACTIVO'] as const;
export type EstadoCliente = typeof estadosCliente[number];

export interface Cliente {
  cliente_id: number;
  nombres: string;
  apellidos: string;
  correo: string;
  telefono: string;
  fecha_registro: Date;
  estado: EstadoCliente;
}
