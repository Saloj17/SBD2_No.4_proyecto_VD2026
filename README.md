# SBD2_No.4_proyecto_VD2026

## Estructura del proyecto

```text
├── Archivos de carga Masiva para el Proyecto-20261216/   # CSVs oficiales del proyecto
├── database/
│   └── postgres/
│       ├── Esquema.sql          # Modelo relacional 3FN + indices + restricciones
│       ├── CargaMasiva.sql        # Carga masiva con COPY + reseteo de secuencias
│       ├── Verificar.sql          # Verificacion de conteos y secuencias
│       └── carga_masiva.sh     # Script de recarga y validacion
│
├── docker-compose.yaml            # Servicios locales: postgres, mongodb y neo4j
└── .env.example                   # Plantilla de variables de entorno
```

## Levantar infraestructura local (Docker)

1. Copiar variables de entorno (opcional si se usan los valores por defecto):

   ```bash
   cp .env.example .env
   ```

2. Levantar los motores:

   ```bash
   docker compose up -d
   ```

   - **PostgreSQL 17:** se inicializa automáticamente con `Esquema.sql` y `CargaMasiva.sql` cuando el volumen está vacío (`localhost:${POSTGRES_PORT:-5432}`).
   - **MongoDB 7:** disponible en `localhost:${MONGO_PORT:-27017}` (los CSVs también están montados en `/csv`).
   - **Neo4j 5:** interfaz web en `http://localhost:7474` y Bolt en `bolt://localhost:7687`.

3. Para recargar y verificar PostgreSQL manualmente en cualquier momento:

   ```bash
   ./database/postgres/load_and_verify.sh
   ```

# Mongo
## Primera vez (SOLO UNA VEZ por computadora)

```powershell
# 1. Levantar los motores
docker compose up -d

# 2. Crear y llenar las tablas de PostgreSQL
docker exec sbd2_postgres psql -U postgres -d ecommerce_db -v ON_ERROR_STOP=1 -f /scripts/Esquema.sql
docker exec sbd2_postgres psql -U postgres -d ecommerce_db -v ON_ERROR_STOP=1 -f /scripts/CargaMasiva.sql
docker exec sbd2_postgres psql -U postgres -d ecommerce_db -v ON_ERROR_STOP=1 -f /scripts/Verificar.sql

# 3. Cargar las especificaciones en MongoDB
cd database\mongo
npm install
npm run cargar

# 4. Instalar la API
cd ..\api
npm install
cd ..\..
```

> **No repetir `CargaMasiva.sql`** si hay datos nuevos que quiera conservar: vacía las tablas antes de cargarlas.

## Cada vez que se trabaje

```powershell
docker compose up -d
cd database\api
npm start
```

La API queda en `http://localhost:3000` y se detiene con `Ctrl + C`.

## Servicios

| Servicio | Dirección |
|---|---|
| PostgreSQL 17 | `localhost:5432` |
| MongoDB 7 | `localhost:27017` |
| Neo4j 5 | `http://localhost:7474` y `bolt://localhost:7687` |

Endpoints y manejo de errores: [database/api/manual.md](database/api/manual.md).