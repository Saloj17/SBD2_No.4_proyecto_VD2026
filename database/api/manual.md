# API REST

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
| PATCH | `/productos/:id` | Modifica los datos principales |
| DELETE | `/productos/:id` | Desactiva el producto |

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

## Clientes, pedidos y pagos

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/salud` | Comprueba que la API responde |
| POST / GET | `/clientes` | Registra y lista clientes |
| GET / PATCH / DELETE | `/clientes/:id` | Consulta, modifica o desactiva un cliente |
| POST / GET | `/pedidos` | Registra y lista pedidos |
| GET | `/pedidos/:id` | Consulta pedido, detalles y pagos |
| PATCH | `/pedidos/:id/estado` | Avanza al siguiente estado |
| POST / GET | `/pagos` | Registra y lista pagos |
| GET | `/pagos/:id` | Consulta un pago |
| PATCH | `/pagos/:id/estado` | Aprueba o rechaza un pago pendiente |

Ejemplo de pedido (el precio y subtotal se calculan en PostgreSQL):

```json
{
  "cliente_id": 1,
  "detalles": [{ "producto_id": 10, "cantidad": 2 }]
}
```

Ejemplo de pago (usar el ID del pedido creado y una referencia única):

```json
{
  "pedido_id": 6001,
  "metodo_pago": "EFECTIVO",
  "monto": 10.00,
  "estado": "PENDIENTE",
  "referencia": "PRUEBA-001"
}
```

Los pedidos descuentan existencias en la misma transacción de sus detalles. Los pagos aprobados acumulados no pueden superar su total. El estado del pedido se actualiza manualmente: PENDIENTE, CONFIRMADO, EN_PREPARACION, ENVIADO, ENTREGADO. Los clientes y productos se desactivan para conservar el historial.

Se conserva el esquema relacional original. Los atributos calculados `subtotal` y `total` se almacenan como redundancia controlada: el esquema comprueba los subtotales y la API calcula el total dentro de la transacción del pedido. El precio unitario de compra permanece histórico aunque se actualice el precio del catálogo.

## Consultas documentales

| Método | Ruta |
|---|---|
| GET | `/especificaciones?garantia_meses=24&conectividad=USB-C` |
| GET | `/especificaciones?color=Azul` |
| GET | `/especificaciones/variantes/colores` |
| GET | `/ordenes-consolidadas?cliente_id=1273` |
| GET | `/ordenes-consolidadas/:id` |
| GET | `/ordenes-consolidadas/productos/:id` |
| GET | `/ordenes-consolidadas/resumen-pagos` |

Las listas de documentos admiten `pagina` y `limite`. Consultas para mongosh: [especificaciones](../mongo/consultas_especificaciones.js) y [órdenes](../mongo/consultas_ordenes.js).

## Neo4j

| Método | Ruta |
|---|---|
| GET | `/grafo/clientes/:id/pedidos` |
| GET | `/grafo/productos/mas-vendidos` |
| GET | `/grafo/categorias/movimiento` |
| GET | `/grafo/clientes/:id/similares` |
| GET | `/grafo/clientes/:id/recomendaciones` |
| GET | `/grafo/clientes/:id/pedidos-pagos` |

## Sincronización

`POST /sincronizacion` utiliza una instantánea de PostgreSQL, sustituye `ordenes_consolidadas` y reconstruye los nodos con etiqueta `SBD2` y sus relaciones. La colección `especificaciones_productos` se conserva.

HTTP `200` indica éxito en ambos destinos, `502` un fallo de uno o más destinos, `500` un fallo de lectura de PostgreSQL y `409` una sincronización concurrente. El resultado detalla el estado de cada motor y permite reintentar el proceso.

Los grafos creados con la versión anterior requieren identificar previamente sus nodos como pertenecientes al proyecto. Verificar su correspondencia y relaciones con PostgreSQL antes de asignar la etiqueta `SBD2`. Los nodos sin esa etiqueta permanecen protegidos durante la reconstrucción.
