# SBD2_No.4_proyecto_VD2026

## Estructura del proyecto

```text
├── Archivos de carga Masiva para el Proyecto-20261216/   # CSVs oficiales del proyecto
├── database/
│   ├── api/                 # API REST en TypeScript
│   ├── mongo/               # Carga y consultas documentales
│   ├── neo4j/               # Restricciones y consultas Cypher
│   └── postgres/
│       ├── Esquema.sql       # Modelo relacional, índices y restricciones
│       ├── CargaMasiva.sql    # Carga con COPY y actualización de secuencias
│       ├── Verificar.sql      # Verificación de conteos y secuencias
│       └── carga_masiva.sh   # Script de recarga y validación
├── postman/                  # Colección de pruebas y manual
├── docker-compose.yaml
└── .env.example
```

## Requisitos

- Docker y Docker Compose para levantar los tres motores y la API.
- Node.js y npm para ejecutar el cargador inicial de especificaciones de MongoDB.
- Los siete CSV en la carpeta `Archivos de carga Masiva para el Proyecto-20261216/`.

## Primera vez

Desde la raíz del proyecto:

1. Copiar las variables de entorno (opcional si se usan los valores por defecto).

   ```bash
   cp .env.example .env
   ```

2. Levantar los motores y la API.

   ```bash
   docker compose up -d --build --wait
   ```

   PostgreSQL ejecuta automáticamente `Esquema.sql` y `CargaMasiva.sql` cuando su volumen está vacío. Se utiliza COPY porque permite cargar muchas filas de cada CSV en una sola operación, conservando los identificadores originales y sus relaciones.

   MongoDB crea las colecciones e índices mediante `init.js`. Neo4j queda listo para recibir los datos durante la sincronización.

3. Cargar las especificaciones de MongoDB con el cargador original.

   ```bash
   cd database/mongo
   npm ci
   npm run cargar
   cd ../..
   ```

   El cargador utiliza `especificaciones_productos_mongodb.csv`. El CSV preparado a partir del JSONL contiene las columnas `producto_id`, `especificaciones_json` y `variantes_json`.

4. Desde Postman, ejecutar la petición `POST http://localhost:3000/sincronizacion` para generar las órdenes consolidadas y el grafo.

   Las instrucciones para usar la colección están en `postman/manual.md`.

## Cada vez que se trabaje

Para iniciar los servicios con los datos ya guardados:

```bash
docker compose up -d
```

Si se modifica el código de la API, reconstruir su imagen:

```bash
docker compose up -d --build api
```

Para consultar el estado de los contenedores:

```bash
docker compose ps
```

Para detener los servicios conservando los datos:

```bash
docker compose stop
```

## Recarga manual de PostgreSQL

Para volver a cargar los datos originales y verificar los registros:

```bash
./database/postgres/carga_masiva.sh
```

**La recarga vacía las tablas del proyecto.** Usar únicamente cuando se quiera restaurar los datos de los CSV originales.

## Servicios

| Servicio | Dirección |
|---|---|
| PostgreSQL 17 | `localhost:5432` |
| MongoDB 7 | `localhost:27017` |
| Neo4j 5 | `http://localhost:7474` y `bolt://localhost:7687` |
| API REST | `http://localhost:3000` |

Endpoints y manejo de errores: `database/api/manual.md`.
