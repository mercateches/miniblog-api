# MiniBlog API

MiniBlog es el proyecto integrador del Módulo 2 de Soy Henry. Es una API
REST hecha con Node.js, Express y PostgreSQL. Permite gestionar autores y
sus publicaciones. Un autor puede tener varias publicaciones y, al eliminarlo,
PostgreSQL también elimina sus publicaciones.

## Estructura de carpetas

| Ruta | Qué contiene |
| --- | --- |
| [`src/`](src/) | `app.js` configura Express, `server.js` inicia la API, `db.js` crea el pool de PostgreSQL y `validation.js` valida las entradas. |
| [`src/routes/`](src/routes/) | Router compartido para las operaciones CRUD de autores y publicaciones. |
| [`src/services/`](src/services/) | Consultas SQL parametrizadas de autores y publicaciones. |
| [`src/middlewares/`](src/middlewares/) | Manejo centralizado de errores y respuestas JSON. |
| [`db/`](db/) | `setup.sql` crea el esquema, `seed.sql` carga los datos iniciales e `init.js` ejecuta ambos scripts para el despliegue. |
| [`test/`](test/) | Pruebas unitarias de validación y pruebas de integración con Supertest y PostgreSQL. |
| [`docs/`](docs/) | Swagger UI, especificación OpenAPI y capturas de evidencia de [uso de IA](docs/evidencias/ia/) y [despliegue](docs/evidencias/deploy/). |

## Ejecutarlo en local

Necesitás Node.js 22 o superior, npm y un servidor PostgreSQL en ejecución.
Los comandos de creación usan el usuario local de PostgreSQL con permiso para
crear bases. Ejecutalos una vez desde la raíz del proyecto.

```bash
npm ci
createdb miniblog_pi2_dev
createdb miniblog_pi2_test
psql -X -v ON_ERROR_STOP=1 -d miniblog_pi2_dev -f db/setup.sql -f db/seed.sql
psql -X -v ON_ERROR_STOP=1 -d miniblog_pi2_test -f db/setup.sql -f db/seed.sql
cp .env.example .env
```

El ejemplo usa el socket de Homebrew en `/tmp` y el usuario local.
Si tu instalación usa TCP o un rol distinto, ajustá las URLs en `.env` con
tu usuario, contraseña si corresponde, host y puerto. `DATABASE_URL` apunta
a desarrollo, `TEST_DATABASE_URL` a pruebas y `PORT` define el puerto HTTP local.

```bash
npm start
```

Con la API en ejecución, abrí otra Terminal para probar estas rutas. Si
cambiaste `PORT`, usá ese valor en las URLs.

```bash
curl -i http://localhost:3000/authors
curl -i http://localhost:3000/posts/author/1
```

Las rutas `/authors` y `/posts` aceptan `GET` y `POST`. Sus rutas con
`/:id` aceptan `GET`, `PUT` y `DELETE`. La ruta
`GET /posts/author/:authorId` incluye el detalle del autor en cada publicación.

## Pruebas

```bash
npm test
```

La suite usa `node:test` y consta de 4 pruebas unitarias y 10 pruebas de
integración. Supertest comprueba las 11 operaciones HTTP con consultas reales
a PostgreSQL, incluidos el detalle del autor en sus publicaciones, los
correos duplicados, las entradas inválidas y los recursos inexistentes.

La integración requiere `TEST_DATABASE_URL` y comprueba con
`current_database()` que está conectada a `miniblog_pi2_test` antes de
ejecutar los casos. Cada caso usa un cliente del pool para abrir una
transacción y atender las solicitudes de la API. Al terminar, ejecuta
`ROLLBACK` y devuelve el cliente al pool. Así, las filas creadas o
modificadas en un caso no afectan a los demás.

El hook final ejecuta `pool.end()` para cerrar las conexiones a PostgreSQL
y permitir que el proceso de Node.js termine. Para ejecutar solo las pruebas
unitarias:

```bash
node --test test/validation.test.js
```

## OpenAPI

La especificación [docs/openapi.json](docs/openapi.json) contiene las 11
operaciones, con parámetros, cuerpos JSON, códigos HTTP y ejemplos.

- **Railway:** [Swagger UI de MiniBlog](https://miniblog-api-production-84cea017.up.railway.app/docs).
- **Local:** ejecutá `npm start` y abrí [http://localhost:3000/docs](http://localhost:3000/docs).
  Si cambiaste `PORT`, usá ese puerto.

En Swagger UI, desplegá `GET /authors` y elegí **Try it out → Execute**.
Copiá un ID del resultado y probá `GET /posts/author/{authorId}`. Swagger
carga el contrato desde `/openapi.json` y hace las peticiones al mismo servidor
que entrega la página. Las operaciones `POST`, `PUT` y `DELETE` modifican los
datos de la base conectada.

## Despliegue en Railway

1. Creá un proyecto en Railway, agregá PostgreSQL y vinculá el repositorio
   de GitHub al servicio de la API en la rama `main`.
2. En el servicio de la API, configurá `DATABASE_URL` con una referencia a
   la variable del servicio PostgreSQL, por ejemplo
   `${{Postgres.DATABASE_URL}}` si ese servicio se llama `Postgres`. Esa es
   la conexión interna. Railway proporciona `PORT` al servicio.
3. Configurá `node db/init.js` como **Pre-deploy Command** y `npm start`
   como **Start Command**. El primer comando aplica setup y seed a la base
   interna; el segundo levanta Express.
4. En **Networking → Public Networking**, generá un dominio para la API.
   El puerto de destino debe coincidir con el que indica el log de Express
   (`8080` en este despliegue). Probá `/authors` y usá el ID de un autor
   devuelto para consultar `/posts/author/:authorId`.

[PostgreSQL en Railway](https://docs.railway.com/databases/postgresql) ·
[Comando previo al despliegue](https://docs.railway.com/deployments/pre-deploy-command) ·
[Red pública](https://docs.railway.com/networking/public-networking)

**URL pública** — [MiniBlog API en Railway](https://miniblog-api-production-84cea017.up.railway.app/authors).

Verifiqué el despliegue el 3 de diciembre de 2026. El pre-deploy informó
`Esquema y datos iniciales de MiniBlog listos` y Express arrancó en el puerto
`8080`. Desde el navegador, las dos rutas públicas devolvieron los datos
esperados de PostgreSQL.

| Solicitud | Resultado observado |
| --- | --- |
| [`GET /authors`](https://miniblog-api-production-84cea017.up.railway.app/authors) | JSON con los 3 autores del seed. Ana García tiene ID 1. |
| [`GET /posts/author/1`](https://miniblog-api-production-84cea017.up.railway.app/posts/author/1) | JSON con 2 publicaciones, ambas con el objeto `author` de Ana García. |

- [Despliegue activo, inicialización de PostgreSQL y arranque en el puerto 8080](docs/evidencias/deploy/06-railway-logs.png)
- [Respuesta pública de `GET /authors`](docs/evidencias/deploy/07-authors.png)
- [Respuesta pública de `GET /posts/author/1`](docs/evidencias/deploy/08-autor.png)

Para ver también el estado HTTP, ejecutá:

```bash
curl -i https://miniblog-api-production-84cea017.up.railway.app/authors
curl -i https://miniblog-api-production-84cea017.up.railway.app/posts/author/1
```

## Registro de uso de IA

La consulta de trabajo fue «Continuemos mi PI2 de SoyHenry, API MiniBlog,
en esta carpeta», con instrucciones para revisar Git, verificar dependencias,
preparar bases separadas y avanzar con validaciones, pruebas, documentación y
despliegue. La IA propuso los comandos para verificar el setup y el seed
desde una nueva conexión. Ejecuté ese bloque en mi Terminal y confirmé
tres autores y cinco publicaciones en cada base. La [captura de planificación](docs/evidencias/ia/01-planificacion.jpg) muestra la consulta original y la primera revisión del repositorio.

La misma consulta sirvió para implementar validaciones y respuestas JSON
de error, preparar casos de prueba y documentar los contratos en OpenAPI.
También ejecuté `npm test` en mi Terminal y pasaron las 11 pruebas.
Las capturas de la consulta y de las verificaciones se guardan en
`docs/evidencias/`.

### Revisión del esquema y prueba SQL

Le pedí a la IA que revisara `db/setup.sql` y `db/seed.sql` contra la guía
del PI2 y explicara la relación 1:N de autores a publicaciones, las
restricciones `UNIQUE` y `NOT NULL`, el índice de `author_id` y
`ON DELETE CASCADE`.

Usé IA para diseñar una prueba SQL reproducible. La ejecuté en una base
dedicada y comprobé el CRUD, la clave foránea y el borrado en cascada.

| Verificación | Resultado |
| --- | --- |
| Setup y seed repetidos | La segunda carga insertó 0 filas. Quedaron 3 autores y 5 publicaciones. |
| `INSERT` y `SELECT` | Creé un autor y dos publicaciones. El `JOIN` devolvió las dos publicaciones del mismo autor. |
| `UPDATE` | Cambié `published` de `false` a `true` en una publicación. |
| Clave foránea | PostgreSQL rechazó una publicación cuyo autor no existía con el código `23503`. |
| `DELETE` y cascada | Borré una publicación directamente y luego borré su autor. La otra publicación se eliminó en cascada y el conteo pasó de 1 a 0. |

Terminé la transacción con `ROLLBACK` para revertir los cambios de prueba.
La salida de mi Terminal confirmó los resultados descritos arriba.
[Consulta y revisión del esquema](docs/evidencias/ia/02-sql.jpg) ·
[Comandos propuestos para la prueba](docs/evidencias/ia/02-sql2.jpg)

### Revisión de los endpoints

Usé IA para revisar las 11 operaciones de autores y publicaciones, sus
validaciones y los códigos HTTP. Las pruebas de integración que ya ejecuté
cubren las 11 operaciones, incluido el listado de publicaciones con el autor
anidado. La revisión añadió casos para el email duplicado al actualizar un
autor y para el uso de `published` al crear o actualizar una publicación.

Ejecuté la suite ampliada en mi Terminal con PostgreSQL. Pasaron las
14 pruebas, incluidos los tres casos nuevos.

[Revisión del CRUD, captura 1](docs/evidencias/ia/03-CRUD.jpg) ·
[Revisión del CRUD, captura 2](docs/evidencias/ia/03-CRUD2.jpg)

### Pruebas automatizadas

Usé IA para revisar la cobertura de la suite y explicar cómo se aíslan los
datos de prueba y por qué se cierra el pool al finalizar. Ejecuté `npm test`
en mi Terminal con la base de pruebas y obtuve 14 pruebas aprobadas y 0 fallidas.

[Consulta sobre las pruebas y resumen de resultados](docs/evidencias/ia/04-pruebas.jpg)

### Documentación OpenAPI

- **Prompt utilizado (extracto).** «Generá un OpenAPI funcional para los
  11 endpoints a partir de lo que implementa la API. Incluí parámetros,
  cuerpos de solicitud, esquemas, ejemplos y respuestas reales».
- **Qué aportó la IA.** Revisó los ejemplos y contrastó el documento con
  Express, las validaciones de entrada y el middleware de errores.
- **Qué quedó en el proyecto.** Amplié el contrato con ejemplos de solicitudes
  y respuestas y documenté cómo abrirlo y probarlo en local.
- **Cómo se verificó.** Se compararon los métodos y rutas de Express con el
  archivo OpenAPI y se verificaron referencias y cuerpos de ejemplo.

[Captura del prompt de OpenAPI y la revisión de las 11 rutas](docs/evidencias/ia/04-openapi-readme.jpg)

Para agregar otra consulta, copiá esta ficha y completala con el prompt real
y el resultado que verificaste.

| Prompt utilizado | Qué aportó la IA | Qué cambié | Cómo lo verifiqué |
| --- | --- | --- | --- |
| Texto de la consulta o enlace a su captura | Propuesta concreta | Cambio incorporado al proyecto | Comando ejecutado y resultado observado |

### Despliegue en Railway

Le pedí a la IA que me guiara para publicar MiniBlog con PostgreSQL en
Railway y verificar dos rutas públicas. Configuré la referencia interna
`DATABASE_URL`, apliqué el setup y el seed con `node db/init.js` y apunté
el dominio al puerto `8080` indicado en el log. La verificación desde el
navegador devolvió los autores del seed y las publicaciones con su autor
anidado.

[Consulta de IA sobre la configuración y verificación del despliegue](docs/evidencias/ia/05-deploy.jpg)
