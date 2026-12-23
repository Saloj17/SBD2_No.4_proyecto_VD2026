# SBD2_No.4_proyecto_VD2026

## Estructura del proyecto

```text
├── Archivos de carga Masiva para el Proyecto-20261216/   # CSVs oficiales del proyecto
├── database/
│   ├── api/                     # API REST en TypeScript
│   ├── mongo/                   # Carga y consultas documentales
│   ├── neo4j/                   # Restricciones y consultas Cypher
│   └── postgres/
│       ├── Esquema.sql          # Modelo relacional 3FN + indices + restricciones
│       ├── CargaMasiva.sql        # Carga masiva con COPY + reseteo de secuencias
│       ├── Verificar.sql          # Verificacion de conteos y secuencias
│       └── carga_masiva.sh     # Script de recarga y validacion
│
├── docker-compose.yaml            # Servicios locales: postgres, mongodb, neo4j y api
└── .env.example                   # Plantilla de variables de entorno
```

## Levantar infraestructura local (Docker)

1. Copiar variables de entorno (opcional si se usan los valores por defecto):

   ```bash
   cp .env.example .env
   ```

2. Levantar los motores y la API:

   ```bash
   docker compose up -d --build --wait
   ```

   - **PostgreSQL 17:** se inicializa automáticamente con `Esquema.sql` y `CargaMasiva.sql` cuando el volumen está vacío (`localhost:${POSTGRES_PORT:-5432}`).
   - **MongoDB 7:** disponible en `localhost:${MONGO_PORT:-27017}` (los CSVs también están montados en `/csv`).
   - **Neo4j 5:** interfaz web en `http://localhost:7474` y Bolt en `bolt://localhost:7687`.
   - **API REST:** disponible en `http://localhost:3000` (o `API_PORT` en `.env`).

3. Para recargar y verificar PostgreSQL manualmente en cualquier momento:

   ```bash
   ./database/postgres/carga_masiva.sh
   ```

# Mongo
## Primera vez (SOLO UNA VEZ por computadora)

```powershell
# Levantar los motores y la API (PostgreSQL se carga al inicializar su volumen)
docker compose up -d --build --wait

# Cargar las especificaciones en MongoDB con el CSV original preparado
cd database/mongo
npm ci
npm run cargar
cd ../..
```

> **No repetir `CargaMasiva.sql`** si hay datos nuevos que quiera conservar: vacía las tablas antes de cargarlas.

El cargador espera `especificaciones_productos_mongodb.csv` dentro de la carpeta de datos. Si se usa el archivo proporcionado en JSONL, se necesita el CSV equivalente con las columnas `producto_id`, `especificaciones_json` y `variantes_json`.

Si no se dispone de Node.js localmente, el mismo cargador puede ejecutarse desde un contenedor Node temporal. Con el nombre de proyecto y las credenciales predeterminados, desde la raíz en Bash:

```bash
docker run --rm --network sbd2_no4_proyecto_vd2026_ecommerce_net \
  --mount "type=bind,src=$PWD/database/mongo,dst=/source,readonly" \
  --mount "type=bind,src=$PWD/Archivos de carga Masiva para el Proyecto-20261216,dst=/csv,readonly" \
  --env-file .env.example -e CSV_PATH=/csv/especificaciones_productos_mongodb.csv \
  node:22-bookworm-slim sh -c 'export MONGO_URI="mongodb://$MONGO_USER:$MONGO_PASSWORD@mongodb:27017/?authSource=admin"; mkdir /tmp/carga; cp /source/package.json /source/package-lock.json /source/cargar_especificaciones.js /tmp/carga/; cd /tmp/carga; npm ci && npm run cargar'
```

Si se personalizan las credenciales, utilizar el archivo `.env` y una URI con los caracteres especiales de autenticación codificados.

## Cada vez que se trabaje

```powershell
docker compose up -d --build --wait
```

La API queda en `http://localhost:3000`. `POST /sincronizacion` actualiza las órdenes de MongoDB y reconstruye el grafo del proyecto. Se pueden detener los servicios con `docker compose stop`, conservando los volúmenes.

## Servicios

| Servicio | Dirección |
|---|---|
| PostgreSQL 17 | `localhost:5432` |
| MongoDB 7 | `localhost:27017` |
| Neo4j 5 | `http://localhost:7474` y `bolt://localhost:7687` |
| API REST | `http://localhost:3000` |

Endpoints y manejo de errores: [database/api/manual.md](database/api/manual.md).
