export interface DatosEspecificacion {
  especificaciones: Record<string, unknown>;
  variantes: Record<string, unknown>[];
}

export interface Especificacion extends DatosEspecificacion {
  producto_id: number;
}
