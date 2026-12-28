import { pg } from '../db';
import { estadosCliente, type Cliente } from '../models/cliente';
import { ErrorHttp } from '../utils/errores';
import { objeto, opcion, paginacion, texto } from '../utils/validacion';

function correo(valor: unknown) {
  const email = texto(valor, 'correo', 150);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrorHttp(400, 'Correo inválido');
  return email;
}

export async function registrarCliente(cuerpo: unknown) {
  const b = objeto(cuerpo);
  const { rows: [cliente] } = await pg.query<Cliente>(
    `INSERT INTO clientes (nombres, apellidos, correo, telefono)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [texto(b.nombres, 'nombres', 100), texto(b.apellidos, 'apellidos', 100),
      correo(b.correo), texto(b.telefono, 'telefono', 30)],
  );
  return cliente;
}

export async function listarClientes(query: Record<string, unknown>) {
  const { limite, offset } = paginacion(query);
  const estado = query.estado === undefined ? null : opcion(query.estado, 'estado', estadosCliente);
  const { rows } = await pg.query<Cliente>(
    `SELECT * FROM clientes WHERE ($1::varchar IS NULL OR estado = $1)
     ORDER BY cliente_id LIMIT $2 OFFSET $3`,
    [estado, limite, offset],
  );
  return rows;
}

export async function obtenerCliente(id: number) {
  const { rows: [cliente] } = await pg.query<Cliente>('SELECT * FROM clientes WHERE cliente_id = $1', [id]);
  if (!cliente) throw new ErrorHttp(404, 'Cliente no encontrado');
  return cliente;
}

export async function actualizarCliente(id: number, cuerpo: unknown) {
  const b = objeto(cuerpo);
  const valores = [
    b.nombres === undefined ? null : texto(b.nombres, 'nombres', 100),
    b.apellidos === undefined ? null : texto(b.apellidos, 'apellidos', 100),
    b.correo === undefined ? null : correo(b.correo),
    b.telefono === undefined ? null : texto(b.telefono, 'telefono', 30),
    b.estado === undefined ? null : opcion(b.estado, 'estado', estadosCliente),
  ];
  if (valores.every(valor => valor === null)) throw new ErrorHttp(400, 'Envíe al menos un campo de cliente');
  const { rows: [cliente] } = await pg.query<Cliente>(
    `UPDATE clientes SET nombres = COALESCE($2, nombres), apellidos = COALESCE($3, apellidos),
       correo = COALESCE($4, correo), telefono = COALESCE($5, telefono), estado = COALESCE($6, estado)
     WHERE cliente_id = $1 RETURNING *`, [id, ...valores],
  );
  if (!cliente) throw new ErrorHttp(404, 'Cliente no encontrado');
  return cliente;
}

export async function desactivarCliente(id: number) {
  const { rowCount } = await pg.query("UPDATE clientes SET estado = 'INACTIVO' WHERE cliente_id = $1", [id]);
  if (!rowCount) throw new ErrorHttp(404, 'Cliente no encontrado');
}
