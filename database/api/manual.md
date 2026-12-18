# Productos y MongoDB

La instalación y el arranque están en el [README principal](../../README.md).

## Qué incluye

- Carga de `especificaciones_productos` desde CSV (360 documentos), con índice único en `producto_id` y `upsert` para no duplicar.
- Tres consultas sobre esa colección: [consultas_especificaciones.js](../mongo/consultas_especificaciones.js).
- Endpoints de productos, conectados a PostgreSQL y MongoDB.

## Endpoints

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/productos` | Crea el producto en PostgreSQL y sus especificaciones en MongoDB |
| GET | `/productos?pagina=1&limite=20` | Lista productos |
| GET | `/productos/:id` | Consulta un producto |
| PUT | `/productos/:id/especificaciones` | Crea o completa especificaciones y variantes |
| GET | `/productos/:id/especificaciones` | Consulta especificaciones y variantes |

Cuerpo para `POST /productos` (en el `PUT` van solo `especificaciones` y `variantes`):

```json
{
  "categoria_id": 1,
  "nombre": "Teclado de prueba",
  "precio": 350,
  "existencias": 10,
  "especificaciones": { "conectividad": "USB-C" },
  "variantes": [{ "color": "Negro" }]
}
```

## Manejo de errores

- Si PostgreSQL falla, se devuelve el error y no se escribe en MongoDB.
- Si MongoDB falla, el producto queda en PostgreSQL y la respuesta avisa que faltan las especificaciones. Se completan después con el `PUT`.
- El `producto_id` es el mismo en los dos motores.

## Pendiente

- Sincronización y consultas de `ordenes_consolidadas`.
- Endpoints de clientes, pedidos, pagos y Neo4j.