# Manual de instalación

* Universidad de San Carlos de Guatemala 
* Facultad de Ingeniería · 
* Escuela de Ciencias y Sistemas 
* Laboratorio de Sistemas de Bases de Datos 2 
* Grupo 4

* Miembros del Grupo

| Carnet | Nombre |
|-------|---------|
| 201900081 | José Luis Saloj |
| 201700858 | Elder Fernando Andrade |
| 202200137 | Johanna Alexandra Pérez Enriquez |
| 202304063 | Angel Jose Cardenas Pocon |


Los comandos son para PowerShell y se ejecutan desde la raíz del proyecto, donde está `docker-compose.yaml`, salvo que se indique otra carpeta.

## 1. Estructura del proyecto

```text
├── Archivos de carga Masiva para el Proyecto-20261216/   # Archivos de datos (no están en Git)
├── database/
│   ├── api/                  # API REST en TypeScript
│   ├── mongo/                # Carga y consultas documentales
│   ├── neo4j/                # Restricciones y consultas Cypher
│   └── postgres/
│       ├── Esquema.sql       # Modelo relacional, índices y restricciones
│       ├── CargaMasiva.sql   # Carga con COPY y actualización de secuencias
│       ├── Verificar.sql     # Verificación de conteos y secuencias
│       └── carga_masiva.sh   # Script de recarga y validación
├── docs/                     # Manual, informe técnico y presentación
├── postman/                  # Colección de pruebas y manual
├── docker-compose.yaml
└── .env.example
```

## 2. Requisitos

- Git.
- Docker Desktop instalado y abierto. Incluye Docker Compose.
- Node.js y npm, para cargar las especificaciones en MongoDB.
- Postman, para probar la API.
- Puertos libres: 5432, 27017, 7474, 7687 y 3000.

## 3. Obtener el proyecto y los datos

1. Clonar el repositorio y entrar a la carpeta:

   ```powershell
   git clone https://github.com/Saloj17/SBD2_No.4_proyecto_VD2026.git
   cd SBD2_No.4_proyecto_VD2026
   ```

2. Copiar en la raíz la carpeta `Archivos de carga Masiva para el Proyecto-20261216`.

   **Esta carpeta no se sube a Git y debe copiarse antes de levantar los servicios.** Debe contener:

   - `categorias.csv`
   - `clientes.csv`
   - `productos.csv`
   - `pedidos.csv`
   - `detalles_pedido.csv`
   - `pagos.csv`
   - `especificaciones_productos_mongodb.jsonl`

## 4. Configuración

Crear el archivo `.env` a partir del ejemplo:

```powershell
Copy-Item .env.example .env
```

Este paso es opcional si se usan los valores por defecto:

| Servicio | Variable | Valor por defecto |
|---|---|---|
| PostgreSQL | `POSTGRES_USER` | `postgres` |
| PostgreSQL | `POSTGRES_PASSWORD` | `postgres123` |
| PostgreSQL | `POSTGRES_DB` | `ecommerce_db` |
| PostgreSQL | `POSTGRES_PORT` | `5432` |
| MongoDB | `MONGO_USER` | `admin` |
| MongoDB | `MONGO_PASSWORD` | `admin123` |
| MongoDB | `MONGO_DB` | `ecommerce_mongo` |
| MongoDB | `MONGO_PORT` | `27017` |
| Neo4j | `NEO4J_USER` | `neo4j` |
| Neo4j | `NEO4J_PASSWORD` | `neo4j1234` |
| Neo4j | `NEO4J_HTTP_PORT` | `7474` |
| Neo4j | `NEO4J_BOLT_PORT` | `7687` |
| API | `API_PORT` | `3000` |

Los usuarios, las contraseñas y los nombres de las bases se deben definir antes de levantar los servicios por primera vez, porque se guardan al crear los volúmenes.

El cargador de MongoDB no lee el archivo `.env`. Si se cambian los valores de MongoDB, hay que definirlos en la terminal antes de la sección 6.2:

```powershell
$env:MONGO_URI = "mongodb://USUARIO:CONTRASEÑA@localhost:PUERTO/?authSource=admin"
$env:MONGO_DB = "NOMBRE_DE_LA_BASE"
```

## 5. Levantar los servicios

```powershell
docker compose up -d --build --wait
docker compose ps
```

La primera vez tarda más porque se descargan las imágenes. Al terminar, los cuatro servicios deben aparecer como `healthy`.

| Servicio | Dirección |
|---|---|
| PostgreSQL 17 | `localhost:5432` |
| MongoDB 7 | `localhost:27017` |
| Neo4j 5 | `http://localhost:7474` y `bolt://localhost:7687` |
| API REST | `http://localhost:3000` |

## 6. Carga inicial de datos

### 6.1 PostgreSQL

La carga es automática. PostgreSQL ejecuta `Esquema.sql` y `CargaMasiva.sql` cuando su volumen está vacío.

Se utiliza `COPY` porque permite cargar muchas filas de cada CSV en una sola operación, conservando los identificadores originales y sus relaciones. Al final se actualizan las secuencias para que los registros nuevos continúen después del último ID cargado.

### 6.2 MongoDB

MongoDB crea las colecciones y los índices mediante `init.js`. Las especificaciones se cargan con un script de Node.js.

1. Crear `especificaciones_productos_mongodb.csv` a partir del JSONL. Si el archivo ya existe, omitir este paso.

   ```powershell
   $dir = "Archivos de carga Masiva para el Proyecto-20261216"
   Get-Content "$dir\especificaciones_productos_mongodb.jsonl" -Encoding UTF8 | ForEach-Object {
     $o = $_ | ConvertFrom-Json
     [pscustomobject]@{
       producto_id = $o.producto_id
       especificaciones_json = ConvertTo-Json -InputObject $o.especificaciones -Depth 10 -Compress
       variantes_json = ConvertTo-Json -InputObject $o.variantes -Depth 10 -Compress
     }
   } | Export-Csv "$dir\especificaciones_productos_mongodb.csv" -NoTypeInformation -Encoding UTF8
   ```

2. Ejecutar el cargador:

   ```powershell
   cd database\mongo
   npm.cmd ci
   npm.cmd run cargar
   cd ..\..
   ```

   En la carga inicial debe indicar 360 documentos en la colección. El script usa `upsert`, por lo que se puede repetir sin duplicar documentos.

### 6.3 Neo4j

Neo4j no necesita una carga aparte. El grafo se genera con la sincronización.

## 7. Sincronización

Genera las órdenes consolidadas en MongoDB y el grafo en Neo4j a partir de PostgreSQL:

```powershell
Invoke-RestMethod -Method Post http://localhost:3000/sincronizacion
```

También se puede enviar `POST http://localhost:3000/sincronizacion` desde Postman. Puede tardar entre 2 y 3 minutos.

La sincronización es manual: se debe repetir cuando cambien los datos de PostgreSQL y se quieran ver en MongoDB y Neo4j.

## 8. Verificar la instalación

1. La API debe responder `estado: OK`:

   ```powershell
   Invoke-RestMethod http://localhost:3000/salud
   ```

2. En PostgreSQL, los registros cargados deben coincidir con los esperados:

   ```powershell
   docker exec sbd2_postgres psql -U postgres -d ecommerce_db -f /scripts/Verificar.sql
   ```

   | Tabla | Registros |
   |---|---:|
   | `categorias` | 12 |
   | `clientes` | 1500 |
   | `productos` | 360 |
   | `pedidos` | 6000 |
   | `detalles_pedido` | 18000 |
   | `pagos` | 5753 |

   Estos valores corresponden a la carga inicial. Cambian al registrar datos con la API o Postman.

3. MongoDB debe devolver las especificaciones y una orden consolidada:

   ```powershell
   Invoke-RestMethod http://localhost:3000/productos/1/especificaciones
   Invoke-RestMethod http://localhost:3000/ordenes-consolidadas/1
   ```

4. Neo4j debe devolver los productos más vendidos:

   ```powershell
   Invoke-RestMethod http://localhost:3000/grafo/productos/mas-vendidos
   ```

## 9. API REST

La API está hecha con Node.js, Express y TypeScript, y es el único punto de acceso a los tres motores. Se levanta junto con ellos en la sección 5.

- Dirección base: `http://localhost:3000`
- Formato: JSON. En las peticiones con cuerpo se envía el encabezado `Content-Type: application/json`.

### 9.1 Clientes (PostgreSQL)

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/clientes` | Registra un cliente |
| GET | `/clientes` | Lista clientes. Filtro: `estado` |
| GET | `/clientes/:id` | Consulta un cliente |
| PATCH | `/clientes/:id` | Modifica los datos enviados |
| DELETE | `/clientes/:id` | Desactiva el cliente y conserva su historial |

Cuerpo para registrar un cliente:

```json
{
  "nombres": "Ana",
  "apellidos": "Prueba",
  "correo": "ana.prueba@example.com",
  "telefono": "55550000"
}
```

### 9.2 Productos y especificaciones (PostgreSQL y MongoDB)

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/productos` | Registra el producto en PostgreSQL y sus especificaciones en MongoDB |
| GET | `/productos` | Lista productos |
| GET | `/productos/:id` | Consulta un producto |
| PATCH | `/productos/:id` | Modifica los datos enviados |
| DELETE | `/productos/:id` | Desactiva el producto |
| GET | `/productos/:id/especificaciones` | Consulta especificaciones y variantes |
| PUT | `/productos/:id/especificaciones` | Guarda o actualiza especificaciones y variantes |
| GET | `/especificaciones` | Busca especificaciones. Filtros: `garantia_meses`, `conectividad` y `color` |
| GET | `/especificaciones/variantes/colores` | Agrupa las variantes por color |

Cuerpo para registrar un producto:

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

Si faltan las especificaciones o falla MongoDB, el producto queda registrado en PostgreSQL y la respuesta avisa qué falta. Se completa después con el PUT, enviando `especificaciones` y `variantes`.

### 9.3 Pedidos (PostgreSQL)

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/pedidos` | Registra un pedido y descuenta existencias en una transacción |
| GET | `/pedidos` | Lista pedidos. Filtros: `cliente_id` y `estado` |
| GET | `/pedidos/:id` | Consulta un pedido con sus detalles y pagos |
| PATCH | `/pedidos/:id/estado` | Cambia el pedido al siguiente estado |

Cuerpo para registrar un pedido:

```json
{
  "cliente_id": 1,
  "detalles": [{ "producto_id": 10, "cantidad": 2 }]
}
```

El precio y el total los calcula la API. El cliente y los productos deben estar activos y tener existencias suficientes.

Para cambiar el estado se envía, por ejemplo, `{ "estado": "CONFIRMADO" }`. El orden es:

`PENDIENTE -> CONFIRMADO -> EN_PREPARACION -> ENVIADO -> ENTREGADO`

### 9.4 Pagos (PostgreSQL)

| Método | Ruta | Qué hace |
|---|---|---|
| POST | `/pagos` | Registra un pago |
| GET | `/pagos` | Lista pagos. Filtros: `pedido_id` y `estado` |
| GET | `/pagos/:id` | Consulta un pago |
| PATCH | `/pagos/:id/estado` | Aprueba o rechaza un pago pendiente |

Cuerpo para registrar un pago, usando el ID de un pedido existente:

```json
{
  "pedido_id": 6001,
  "metodo_pago": "EFECTIVO",
  "monto": 10.00,
  "estado": "PENDIENTE",
  "referencia": "PRUEBA-001"
}
```

- Métodos de pago: `TARJETA`, `TRANSFERENCIA`, `EFECTIVO` y `BILLETERA_DIGITAL`.
- Estados: `PENDIENTE`, `APROBADO` y `RECHAZADO`.
- La referencia debe ser única y los pagos aprobados no pueden superar el total del pedido.

### 9.5 Órdenes consolidadas (MongoDB)

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/ordenes-consolidadas` | Lista órdenes. Filtros: `cliente_id` y `estado` |
| GET | `/ordenes-consolidadas/:id` | Consulta una orden por el ID del pedido |
| GET | `/ordenes-consolidadas/productos/:id` | Busca las órdenes que contienen un producto |
| GET | `/ordenes-consolidadas/resumen-pagos` | Agrupa los pagos por método y estado |

### 9.6 Grafo (Neo4j)

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/grafo/clientes/:id/pedidos` | Consulta los pedidos de un cliente |
| GET | `/grafo/clientes/:id/pedidos-pagos` | Consulta pedidos con sus productos y pagos |
| GET | `/grafo/clientes/:id/similares` | Busca clientes con compras similares |
| GET | `/grafo/clientes/:id/recomendaciones` | Recomienda productos a un cliente |
| GET | `/grafo/productos/mas-vendidos` | Lista los productos más vendidos |
| GET | `/grafo/categorias/movimiento` | Lista las categorías con mayor movimiento |

Las últimas cuatro rutas aceptan el parámetro `limite`.

### 9.7 Estado y sincronización

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/salud` | Verifica que la API esté en ejecución. No revisa los motores |
| POST | `/sincronizacion` | Actualiza MongoDB y Neo4j con los datos de PostgreSQL |

### 9.8 Paginación

Los listados de clientes, productos, pedidos, pagos, especificaciones y órdenes aceptan `pagina` y `limite`. Por defecto se devuelve la página 1 con 20 registros; el máximo es 100.

```text
GET http://localhost:3000/pedidos?cliente_id=1273&pagina=1&limite=10
```

### 9.9 Códigos de respuesta

| Código | Significado |
|---|---|
| 200 | Consulta o modificación correcta |
| 201 | Registro creado |
| 204 | Registro desactivado, sin contenido en la respuesta |
| 400 | Datos inválidos |
| 404 | Registro o ruta no encontrada |
| 409 | Conflicto: valor repetido, existencias insuficientes, cambio de estado no permitido o sincronización en curso |
| 500 | Error interno o, al sincronizar, error al leer PostgreSQL |
| 502 | La sincronización falló en MongoDB, en Neo4j o en ambos |
| 503 | Una base de datos no está disponible |

Los errores se devuelven con el formato `{ "error": "mensaje" }`. En los códigos 500 y 502 de la sincronización se devuelve el resultado de cada motor.

### 9.10 Pruebas con Postman

1. Importar `postman/SBD2_No.4_proyecto_VD2026.postman_collection.json`.
2. Revisar que la variable `baseUrl` tenga la dirección de la API.
3. Ejecutar las carpetas en orden, de la 01 a la 09.

Cada ejecución completa agrega datos de prueba. Más detalles en `postman/manual.md` y `database/api/manual.md`.

## 10. Uso diario

Iniciar los servicios con los datos ya guardados:

```powershell
docker compose up -d --wait
```

Reconstruir la API después de modificar su código:

```powershell
docker compose up -d --build api
```

Detener los servicios conservando los datos:

```powershell
docker compose stop
```

## 11. Recarga manual de PostgreSQL

**La recarga vacía las tablas del proyecto.** Usarla únicamente para restaurar los datos de los CSV originales.

```powershell
docker exec sbd2_postgres psql -v ON_ERROR_STOP=1 -U postgres -d ecommerce_db -f /scripts/Esquema.sql
docker exec sbd2_postgres psql -v ON_ERROR_STOP=1 -U postgres -d ecommerce_db -f /scripts/CargaMasiva.sql
docker exec sbd2_postgres psql -v ON_ERROR_STOP=1 -U postgres -d ecommerce_db -f /scripts/Verificar.sql
```

En Linux o macOS se puede usar `bash database/postgres/carga_masiva.sh`, que ejecuta los mismos tres archivos. En Git Bash para Windows se deben usar los comandos anteriores desde PowerShell, porque Git Bash cambia las rutas `/scripts/...`.

Después de la recarga hay que repetir la sincronización de la sección 7.
