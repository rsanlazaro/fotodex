# Guía: conectar Google Drive a Fotodex

Tiempo estimado: 15–20 minutos. Solo se hace una vez.

La app no usa tu cuenta personal de Google directamente. Usa una **service account** (una "cuenta robot" de Google) a la que le compartes **solo** la carpeta de la galería. Las funciones de Netlify hablan con Drive usando esa cuenta, así que las fotos siguen siendo privadas en Drive y la clave nunca llega al navegador.

---

## 1. Prepara la carpeta en Drive

Crea **una sola carpeta** en tu Google Drive, por ejemplo **Galería**, y mete ahí todas las fotos sueltas. No hacen falta subcarpetas: la app las ordena sola por año y mes.

- La fecha sale de los datos EXIF de cada foto (la fecha en que se tomó), que Drive lee automáticamente.
- Si una foto no trae EXIF (capturas de pantalla, fotos reenviadas por WhatsApp, imágenes editadas), se usa la fecha en que la subiste a Drive. En la app se nota porque dice "(subida, sin EXIF)".
- Solo cuentan las imágenes que estén directamente en esa carpeta. Las subcarpetas se ignoran.
- Recién subida una foto, Drive puede tardar unos minutos en leer su EXIF y generar la miniatura.

Abre la carpeta **Galería** y copia su **ID** de la URL:

```
https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz
                                       └────────── este es el ID ──────────┘
```

## 2. Crea un proyecto en Google Cloud

1. Entra a https://console.cloud.google.com/ con tu cuenta de Google.
2. Arriba, en el selector de proyectos, pulsa **Proyecto nuevo**. Nómbralo, por ejemplo, `fotodex` y créalo.
3. Asegúrate de que ese proyecto quede seleccionado arriba.

## 3. Activa la API de Google Drive

1. Menú ☰ → **APIs y servicios** → **Biblioteca**.
2. Busca **Google Drive API** y pulsa **Habilitar**.

## 4. Crea la service account y su clave

1. Menú ☰ → **IAM y administración** → **Cuentas de servicio** → **Crear cuenta de servicio**.
2. Nombre: `fotodex-drive`. Pulsa **Crear y continuar**. Los pasos de roles y acceso son opcionales: sáltalos con **Listo**.
3. Abre la cuenta recién creada y copia su correo. Se ve así:
   `fotodex-drive@fotodex-123456.iam.gserviceaccount.com`
4. Pestaña **Claves** → **Agregar clave** → **Crear clave nueva** → tipo **JSON** → **Crear**.
   Se descarga un archivo `.json`. **Guárdalo en un lugar seguro y nunca lo subas a GitHub** (el `.gitignore` ya lo excluye si lo llamas `service-account*.json`).

> Si al crear la clave aparece "La creación de claves de cuenta de servicio está inhabilitada", tu cuenta tiene activa la política `iam.disableServiceAccountKeyCreation`. En una cuenta personal de Gmail no suele pasar; en una cuenta de empresa o escuela habría que pedir al administrador que la desactive para este proyecto.

## 5. Comparte la carpeta con la service account

1. En Drive, clic derecho sobre **Galería** → **Compartir**.
2. Pega el correo de la service account.
3. Permiso: **Editor** (necesario para guardar las descripciones desde la web). Si solo quieres ver, **Lector** basta y la edición fallará con un error de permisos.
4. Desmarca "Notificar a las personas" y pulsa **Compartir**.

La service account solo ve esta carpeta y lo que hay dentro. Nada más de tu Drive.

## 6. Configura las variables de entorno en Netlify

En Netlify: tu sitio → **Site configuration** → **Environment variables** → **Add a variable**. Crea estas:

| Variable | Valor |
|---|---|
| `DRIVE_ROOT_FOLDER_ID` | El ID de la carpeta Galería (paso 1) |
| `GOOGLE_CLIENT_EMAIL` | El campo `client_email` del JSON |
| `GOOGLE_PRIVATE_KEY` | El campo `private_key` del JSON, completo, desde `-----BEGIN PRIVATE KEY-----` hasta `-----END PRIVATE KEY-----\n` |
| `ACCESS_PASSWORD` | La contraseña para entrar a la galería. Obligatoria: sin ella la galería no abre |
| `UNLOCK_AT` | Opcional. Fecha de apertura con zona horaria. Sin ella se usa Año Nuevo: `2027-01-01T00:00:00-06:00` |
| `EDIT_PIN` | Una clave que tú inventes para poder editar descripciones desde la web. Déjala sin crear si no quieres edición |

Notas sobre `GOOGLE_PRIVATE_KEY`:
- Pega el valor **sin** las comillas de los extremos.
- Puede quedarse con los `\n` literales tal como vienen en el JSON; el código los convierte.
- Marca la opción **Contains secret values** si Netlify la ofrece.

Notas sobre `ACCESS_PASSWORD` y `UNLOCK_AT`:
- No les pongas el prefijo `VITE_`: eso las publicaría en el código del navegador.
- Si marcas `ACCESS_PASSWORD` como secreta, no uses una palabra que aparezca en el código (por ejemplo `PIKACHU`): Netlify busca los valores secretos en el repo y cancela el despliegue si los encuentra.
- Para probar la contraseña antes de la fecha, pon `UNLOCK_AT` en una fecha pasada (`2026-01-01T00:00:00-06:00`), vuelve a desplegar y después bórrala.

Después de guardar las variables: **Deploys** → **Trigger deploy** → **Deploy site** para que las funciones las lean.

> No subas el JSON entero como una sola variable: AWS Lambda (donde corren las funciones) limita las variables de entorno a 4 KB en total, por eso se usan solo el correo y la clave.

## 7. Comprueba que funciona

Entra al sitio con la contraseña (o usa `UNLOCK_AT` como se explica arriba si todavía no abre) y después abre en el navegador `https://TU-SITIO.netlify.app/api/photos`. Deberías ver algo así:

```json
{"photos":[{"id":"...","name":"IMG_0412.jpg","date":"2026-07-03T18:22:10","dateSource":"exif",...}]}
```

Errores comunes:

| Mensaje | Qué revisar |
|---|---|
| `not_configured` | Falta alguna variable, o no volviste a desplegar después de crearlas |
| `locked` | Todavía no llega la fecha de apertura (`UNLOCK_AT`) |
| `auth_required` | Falta entrar al sitio con la contraseña |
| `forbidden` / 403 | No compartiste la carpeta con el correo de la service account, o la API de Drive no está habilitada |
| `not_found` / 404 | El `DRIVE_ROOT_FOLDER_ID` está mal copiado |
| `drive_error` con "invalid_grant" | `GOOGLE_PRIVATE_KEY` incompleta o con comillas de más |
| `{"photos":[]}` | La carpeta está vacía, o las fotos están en subcarpetas en vez de directamente en ella |

## 8. Probar en tu computadora (opcional)

```bash
npm install
npm install -g netlify-cli
cp .env.example .env      # y rellena los valores
netlify dev               # abre http://localhost:8888
```

Para ver la interfaz con datos de ejemplo sin conectar Drive: pon `VITE_DEMO=true` en `.env` y ejecuta `npm run dev`.

---

## Cómo funcionan las descripciones

Cada foto tiene una descripción corta (máx. 140 caracteres) tipo entrada de Pokédex. Se guarda en el campo **Descripción** del propio archivo en Drive, así que no hay base de datos:

- **Desde Drive:** clic derecho en la foto → **Información del archivo** → **Detalles** → campo **Descripción**.
- **Desde la web:** selecciona la foto → **✎ EDITAR** → escribe → pon tu `EDIT_PIN` → **GUARDAR**. La clave se recuerda mientras la pestaña esté abierta.

## Seguridad, en corto

- La clave de la service account vive solo en Netlify; el navegador nunca la ve.
- Las funciones solo leen o modifican archivos que estén directamente dentro de la carpeta de la galería.
- Las fotos solo se ven después de la fecha de apertura y con la contraseña. Lo comprueba el servidor, no el navegador.
