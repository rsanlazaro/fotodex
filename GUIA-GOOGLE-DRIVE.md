# Guía: conectar Google Drive a Fotodex

Tiempo estimado: 15–20 minutos. Solo se hace una vez.

La app no usa tu cuenta personal de Google directamente. Usa una **service account** (una "cuenta robot" de Google) a la que le compartes **solo** la carpeta de la galería. Las funciones de Netlify hablan con Drive usando esa cuenta, así que las fotos siguen siendo privadas en Drive y la clave nunca llega al navegador.

---

## 1. Prepara la carpeta en Drive

Crea esta estructura en tu Google Drive:

```
Galería/
├── 2025/
│   ├── 08-Agosto/
│   └── 11-Noviembre/
└── 2026/
    ├── 01-Enero/
    ├── 03-Marzo/
    └── 07-Julio/
```

Reglas:
- Las carpetas de año se llaman con 4 dígitos: `2026`.
- Las carpetas de mes **empiezan** con el número de mes: `07-Julio` (también sirve `7`, `07 Julio`).
- Las fotos van dentro de la carpeta del mes. Cualquier imagen (JPG, PNG, HEIC, etc.).
- Lo que no siga estas reglas se ignora.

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

En Netlify: tu sitio → **Site configuration** → **Environment variables** → **Add a variable**. Crea estas cuatro:

| Variable | Valor |
|---|---|
| `DRIVE_ROOT_FOLDER_ID` | El ID de la carpeta Galería (paso 1) |
| `GOOGLE_CLIENT_EMAIL` | El campo `client_email` del JSON |
| `GOOGLE_PRIVATE_KEY` | El campo `private_key` del JSON, completo, desde `-----BEGIN PRIVATE KEY-----` hasta `-----END PRIVATE KEY-----\n` |
| `EDIT_PIN` | Una clave que tú inventes para poder editar descripciones desde la web. Déjala sin crear si no quieres edición |

Notas sobre `GOOGLE_PRIVATE_KEY`:
- Pega el valor **sin** las comillas de los extremos.
- Puede quedarse con los `\n` literales tal como vienen en el JSON; el código los convierte.
- Marca la opción **Contains secret values** si Netlify la ofrece.

Después de guardar las variables: **Deploys** → **Trigger deploy** → **Deploy site** para que las funciones las lean.

> No subas el JSON entero como una sola variable: AWS Lambda (donde corren las funciones) limita las variables de entorno a 4 KB en total, por eso se usan solo el correo y la clave.

## 7. Comprueba que funciona

Abre en el navegador `https://TU-SITIO.netlify.app/api/tree`. Deberías ver algo así:

```json
{"years":[{"id":"...","year":"2026","months":[{"folder":"07-Julio","month":7,"count":2}],"total":2}]}
```

Errores comunes:

| Mensaje | Qué revisar |
|---|---|
| `not_configured` | Falta alguna variable, o no volviste a desplegar después de crearlas |
| `forbidden` / 403 | No compartiste la carpeta con el correo de la service account, o la API de Drive no está habilitada |
| `not_found` / 404 | El `DRIVE_ROOT_FOLDER_ID` está mal copiado |
| `drive_error` con "invalid_grant" | `GOOGLE_PRIVATE_KEY` incompleta o con comillas de más |
| `{"years":[]}` | Las carpetas de año no se llaman con 4 dígitos |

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
- Las funciones solo leen o modifican archivos que estén exactamente en `Galería/<año>/<mes>/`.
- Ojo: **cualquiera con el enlace del sitio puede ver las fotos**. Si quieres que sea privado, se puede añadir después la protección por contraseña de Netlify o Netlify Identity.
