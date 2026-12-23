# Manual de Postman

## Antes de empezar

Levantar los contenedores del proyecto desde la raíz:

```bash
docker compose up -d
```

La API usa `http://localhost:3000` por defecto. También se necesita que PostgreSQL tenga sus datos cargados y MongoDB tenga las especificaciones de los productos. Los pasos de carga están en el README principal.

## Importar la colección

1. Abrir Postman y presionar Import.
2. Seleccionar el archivo `SBD2_No.4_proyecto_VD2026.postman_collection.json`.
3. Buscar la colección con el nombre `SBD2_No.4_proyecto_VD2026`.
4. Entrar a la pestaña Variables de la colección y revisar que `baseUrl` tenga la dirección de la API. Si se cambió el puerto, se cambia ese valor.

Las demás variables ya se encuentran dentro de la colección. Cuando se registra un cliente, producto, pedido o pago, se guarda su ID para poder usarlo en las siguientes peticiones.

## Ejecutar las pruebas

Se puede abrir la colección y seleccionar Run para ejecutar todas las peticiones desde el Runner de Postman. Las carpetas se deben ejecutar en el siguiente orden:

1. Inicio y datos originales: verifica la conexión, los datos cargados y realiza la primera sincronización.
2. Clientes: registra un cliente de prueba y consulta sus datos.
3. Productos y especificaciones: registra dos productos y completa las especificaciones pendientes.
4. Pedidos: registra un pedido con los productos creados y verifica el total y las existencias.
5. Pagos: registra tres pagos y comprueba que el monto aprobado no supere el total.
6. Sincronización del registro: pasa los nuevos datos de PostgreSQL a MongoDB y Neo4j.
7. MongoDB: consulta las especificaciones y las órdenes consolidadas.
8. Neo4j: consulta pedidos, productos más vendidos y recomendaciones.
9. Modificaciones y desactivaciones: actualiza datos y desactiva el cliente y uno de los productos de prueba.
10. Sincronización final: revisa los cambios en los otros motores y repite la sincronización para comprobar que no se generen duplicados.

Al terminar, en el Runner aparecen los resultados de las pruebas de cada petición. Hay peticiones que esperan errores como 400, 404 o 409, porque sirven para comprobar las validaciones de la API.

## Probar peticiones por separado

También se puede seleccionar una petición y presionar Send. Si se necesita probar un pedido o pago, primero se deben ejecutar las peticiones que crean los datos que utiliza, o colocar los IDs correspondientes en las variables de la colección.

Cada ejecución completa registra datos de prueba nuevos. Por eso es preferible usar una base de pruebas. La sincronización se ejecuta manualmente con `POST /sincronizacion` para que los cambios se reflejen en MongoDB y Neo4j.
