# Manual de la API REST

Los pasos para levantar el proyecto están en el README de la raíz. La API usa el puerto 3000 por defecto y las peticiones se pueden hacer desde Postman.

## Productos y MongoDB

La carga inicial de MongoDB tiene 360 documentos de la colección `especificaciones_productos`. Tiene un índice único sobre `producto_id` y se usa `upsert` para poder guardar o actualizar sus especificaciones sin generar duplicados.

Las tres consultas de especificaciones están en `database/mongo/consultas_especificaciones.js`.

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/productos` | Registra el producto en PostgreSQL y sus especificaciones en MongoDB |
| GET | `/productos?pagina=1&limite=20` | Lista productos |
| GET | `/productos/:id` | Busca un producto por su ID |
| PUT | `/productos/:id/especificaciones` | Guarda o actualiza las especificaciones y variantes |
| GET | `/productos/:id/especificaciones` | Consulta las especificaciones y variantes |
| PATCH | `/productos/:id` | Modifica los datos del producto |
| DELETE | `/productos/:id` | Desactiva el producto |

Ejemplo para registrar un producto:

```json
{
  "categoria_id": 1,
  "nombre": "Teclado de prueba",
  "precio": 350,
  "existencias": 10,
  "especificaciones": {
    "conectividad": "USB-C"
  },
  "variantes": [
    {
      "color": "Negro"
    }
  ]
}
```

Para actualizar las especificaciones con PUT se envían únicamente los campos `especificaciones` y `variantes`.

Si falla el registro en PostgreSQL, se devuelve un error y no se guarda nada en MongoDB. Si el producto se guardó en PostgreSQL pero falló MongoDB, la respuesta avisa que quedan pendientes las especificaciones. Se pueden completar después con el PUT, usando el mismo ID del producto.

## Clientes, pedidos y pagos

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/salud` | Verifica que la API esté funcionando |
| POST / GET | `/clientes` | Registra y lista clientes |
| GET / PATCH / DELETE | `/clientes/:id` | Consulta, modifica o desactiva un cliente |
| POST / GET | `/pedidos` | Registra y lista pedidos |
| GET | `/pedidos/:id` | Consulta un pedido con sus detalles y pagos |
| PATCH | `/pedidos/:id/estado` | Cambia el pedido al siguiente estado |
| POST / GET | `/pagos` | Registra y lista pagos |
| GET | `/pagos/:id` | Consulta un pago |
| PATCH | `/pagos/:id/estado` | Aprueba o rechaza un pago pendiente |

Ejemplo de un pedido:

```json
{
  "cliente_id": 1,
  "detalles": [
    {
      "producto_id": 10,
      "cantidad": 2
    }
  ]
}
```

Al crear el pedido se consulta el precio del producto en PostgreSQL, se calculan los subtotales y se descuentan las existencias. Todo se hace en una transacción para que, si algo falla, se puedan revertir los cambios.

Se conservaron los campos `subtotal` y `total` del modelo original, que son datos calculados y se mantienen almacenados. El subtotal se comprueba con una restricción de PostgreSQL y el total se calcula al registrar el pedido. Si luego cambia el precio del producto, el pedido conserva el precio con el que fue comprado.

Ejemplo de un pago, usando el ID del pedido que se creó:

```json
{
  "pedido_id": 6001,
  "metodo_pago": "EFECTIVO",
  "monto": 10.00,
  "estado": "PENDIENTE",
  "referencia": "PRUEBA-001"
}
```

Un pedido puede tener varios pagos. La suma de los pagos aprobados no puede superar el total del pedido y cada referencia de pago debe ser única.

El estado del pedido se cambia manualmente en este orden:

`PENDIENTE -> CONFIRMADO -> EN_PREPARACION -> ENVIADO -> ENTREGADO`

Los clientes y productos se desactivan para conservar su historial de pedidos.

## Consultas de MongoDB

### Especificaciones

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/especificaciones?garantia_meses=24&conectividad=USB-C` | Busca productos por garantía y conectividad |
| GET | `/especificaciones?color=Azul` | Busca productos que tienen una variante azul |
| GET | `/especificaciones/variantes/colores` | Agrupa las variantes por color |

### Órdenes consolidadas

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/ordenes-consolidadas?cliente_id=1273` | Busca las órdenes de un cliente |
| GET | `/ordenes-consolidadas/:id` | Consulta una orden |
| GET | `/ordenes-consolidadas/productos/:id` | Busca las órdenes que tienen un producto |
| GET | `/ordenes-consolidadas/resumen-pagos` | Agrupa los pagos por método y estado |

Para las consultas que devuelven listas se pueden usar los parámetros `pagina` y `limite`.

Los archivos con las consultas para mongosh están en `database/mongo/consultas_especificaciones.js` y `database/mongo/consultas_ordenes.js`.

## Consultas de Neo4j

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/grafo/clientes/:id/pedidos` | Consulta los pedidos de un cliente |
| GET | `/grafo/productos/mas-vendidos` | Lista los productos más vendidos |
| GET | `/grafo/categorias/movimiento` | Consulta las categorías con mayor movimiento |
| GET | `/grafo/clientes/:id/similares` | Busca clientes con compras similares |
| GET | `/grafo/clientes/:id/recomendaciones` | Recomienda productos a un cliente |
| GET | `/grafo/clientes/:id/pedidos-pagos` | Consulta pedidos junto con sus productos y pagos |

## Sincronización

Para sincronizar las bases se hace una petición POST a `/sincronizacion`.

Primero se leen los datos actuales de PostgreSQL. Con esa información se crea de nuevo la colección de órdenes consolidadas en MongoDB y se reconstruye el grafo de Neo4j. La colección de especificaciones se mantiene porque sus datos pertenecen a MongoDB.

Los nodos de nuestro proyecto tienen la etiqueta `SBD2`, que sirve para saber cuáles se pueden reconstruir. Si se tiene un grafo de la versión anterior, primero hay que comprobar que sus nodos y relaciones corresponden a PostgreSQL antes de agregarles esa etiqueta.

La respuesta de la sincronización indica el resultado de cada base de datos:

- 200: se completó la sincronización en los dos motores.
- 502: falló uno o ambos motores de destino.
- 500: falló la lectura de PostgreSQL.
- 409: ya hay una sincronización en proceso.

Si ocurre un error, se puede volver a ejecutar la sincronización.

## Pruebas con Postman

Dentro de la carpeta `postman` está el archivo para importar en Postman:

- `SBD2_No.4_proyecto_VD2026.postman_collection.json`

En la pestaña Variables de la colección se verifica que `baseUrl` tenga la dirección de la API. Por defecto es `http://localhost:3000`. Para hacer las pruebas, las bases deben estar levantadas y con la carga inicial terminada.

Se ejecuta la colección desde el Runner en el orden de las carpetas 01 a 09. Los IDs se guardan en las variables de la colección para utilizarlos en las siguientes peticiones. Las pruebas revisan los códigos de respuesta y algunos valores, como los totales y los conteos de la sincronización.

Durante el recorrido se registra un cliente, dos productos, un pedido y dos pagos con datos de prueba únicos. También se comprueba la sincronización, las consultas de los tres motores y los cambios de información. Al final se desactiva el cliente de prueba y uno de los productos, conservando sus pedidos. La colección se puede volver a ejecutar en un entorno de pruebas.
