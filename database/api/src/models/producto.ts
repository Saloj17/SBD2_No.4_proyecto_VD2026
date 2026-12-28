export interface Categoria {
  categoria_id: number;
  nombre: string;
  descripcion: string;
  activa: boolean;
}

export interface Producto {
  producto_id: number;
  categoria_id: number;
  nombre: string;
  descripcion: string;
  precio: string;
  existencias: number;
  activo: boolean;
  fecha_creacion: Date;
}
