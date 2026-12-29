<div align="center">

<img src="docs/banner.svg" alt="Fotodex" width="100%">

# Fotodex

**Una galería de fotos personal con forma de Pokédex en pixel art.**
Tú subes fotos a una carpeta de Google Drive y Fotodex las ordena solas por año y mes.

![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![Netlify](https://img.shields.io/badge/Netlify-Functions-00C7B7?logo=netlify&logoColor=white)
![Google Drive](https://img.shields.io/badge/Google%20Drive-API%20v3-4285F4?logo=googledrive&logoColor=white)
![Node](https://img.shields.io/badge/Node-%E2%89%A520-339933?logo=nodedotjs&logoColor=white)

[Características](#-características) · [Cómo funciona](#-cómo-funciona) · [Puesta en marcha](#-puesta-en-marcha) · [Desarrollo local](#-desarrollo-local) · [API](#-api)

</div>

---

## ✨ Características

- 🎮 **Interfaz de Pokédex:** carcasa morada con lente y LEDs, pantalla principal y pantalla de datos.
- 🕹️ **Cruceta y botones A/B:** mueves un cursor `◀ AQUÍ` entre tarjetas, **A** abre y **B** vuelve. También con teclado.
- 📅 **Orden automático por fecha:** usa la fecha EXIF en que se tomó la foto. Si no hay EXIF, usa la fecha de subida.
- 🗂️ **Sin base de datos:** Google Drive es la única fuente. Las fotos nuevas aparecen solas.
- ✏️ **Descripciones tipo entrada de Pokédex:** se guardan en el campo *Descripción* del archivo en Drive. Se editan desde Drive o desde la web, con clave.
- 🐾 **Sprites animados:** cada foto lleva un Pokémon que se balancea y brinca al tocarlo.
- ⏳ **Cuenta atrás y contraseña:** un Snorlax bloquea la entrada hasta Año Nuevo y después pide una contraseña.
- 🔒 **Drive privado:** las fotos no se hacen públicas. Las sirve una función con una service account.
- ♿ **Accesible:** botones reales, foco visible y respeta *reducir movimiento*.

## 🧭 Cómo funciona

```mermaid
flowchart LR
    U[📱 Navegador<br/>React] -->|/api/photos| F[⚙️ Netlify Functions]
    U -->|/api/image| F
    U -->|/api/describe| F
    F -->|service account| D[(📁 Google Drive<br/>carpeta Galería)]
```

| Pantalla | Qué muestra |
|---|---|
| **Inicio** | Un cartucho por año con el número de meses y fotos |
| **Año** | Un cartucho por mes con fotos |
| **Mes** | Las fotos como tarjetas `Nº 001`, `Nº 002`… ordenables por nombre o fecha |
| **Vista ampliada** | La foto grande con un cuadro de diálogo, anterior / siguiente y *Abrir en Drive* |

### Controles

| Botón | Teclado | Acción |
|:---:|:---:|---|
| ✚ Cruceta | ← ↑ → ↓ | Mover el cursor |
| 🔴 **A** | `A` · `Enter` | Abrir carpeta / ampliar foto |
| 🔵 **B** | `B` · `Esc` · `Retroceso` | Volver |

## 🚀 Puesta en marcha

> [!TIP]
> ¿Quieres ver la interfaz antes de conectar Drive? Pon `VITE_DEMO=true` y ejecuta `npm run dev`. Verás datos de ejemplo.

1. **Sube este repo a GitHub.**
2. **Crea el sitio en Netlify:** *Add new site → Import an existing project → GitHub* y elige el repo. `netlify.toml` ya define el build (`npm run build`, carpeta `dist`).
3. **Conecta Google Drive:** sigue la guía paso a paso **[GUIA-GOOGLE-DRIVE.md](GUIA-GOOGLE-DRIVE.md)** (unos 15 minutos).
4. **Pon las variables de entorno** en *Site configuration → Environment variables* y vuelve a desplegar:

| Variable | Para qué |
|---|---|
| `DRIVE_ROOT_FOLDER_ID` | ID de la carpeta de Drive con las fotos |
| `GOOGLE_CLIENT_EMAIL` | `client_email` del JSON de la service account |
| `GOOGLE_PRIVATE_KEY` | `private_key` del JSON de la service account |
| `ACCESS_PASSWORD` | Contraseña para entrar a la galería (obligatoria: sin ella no abre) |
| `UNLOCK_AT` | Fecha de apertura con zona horaria (opcional). Por defecto `2027-01-01T00:00:00-06:00` |
| `EDIT_PIN` | Clave para editar descripciones desde la web (opcional) |

> [!IMPORTANT]
> Nunca subas a GitHub el JSON de la service account ni el archivo `.env`. El `.gitignore` ya los excluye.

## 💻 Desarrollo local

```bash
npm install
cp .env.example .env     # rellena los valores

npm run dev              # solo la interfaz (con VITE_DEMO=true usa datos de ejemplo)
npx netlify dev          # interfaz + funciones en http://localhost:8888
npm run build            # build de producción en dist/
```

## 🔌 API

Todas las rutas son Netlify Functions (`netlify/functions/`).

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/session` | Estado para esta visita: `locked`, `password` u `open`, y la fecha de apertura |
| `POST` | `/api/login` | `{ password }` guarda una cookie firmada durante 30 días. Máx. 10 intentos por minuto |
| `GET` | `/api/photos` | Todas las fotos de la carpeta: nombre, fecha (EXIF o subida), descripción y enlace a Drive |
| `GET` | `/api/image?id=<id>&size=thumb\|large` | La imagen (480 px o 1600 px), con caché en el navegador |
| `POST` | `/api/describe` | `{ id, description, pin }` guarda la descripción en Drive (máx. 140 caracteres) |

`photos`, `image` y `describe` responden 403 antes de la apertura y 401 sin haber escrito la contraseña.

## 📁 Estructura

```
fotodex/
├── netlify/
│   ├── functions/      # session, login, photos, image, describe
│   └── lib/            # cliente de Drive, control de acceso y utilidades HTTP
├── src/
│   ├── components/     # puerta de entrada, tarjetas, sprite, descripción, vista ampliada
│   ├── App.jsx         # navegación Año › Mes › Fotos, cursor y botones
│   ├── library.js      # agrupa las fotos por año y mes
│   ├── sprites.js      # sprites de PokéAPI
│   └── styles.css      # estilo Pokédex
├── GUIA-GOOGLE-DRIVE.md
└── netlify.toml
```

## 🛡️ Seguridad

- La clave de la service account solo vive en Netlify. El navegador nunca la ve.
- Las funciones solo leen o modifican archivos que estén directamente en la carpeta de la galería.
- Editar descripciones requiere la clave `EDIT_PIN`.
- La fecha de apertura y la contraseña se comprueban en el servidor, también para cada imagen. Si cambias `ACCESS_PASSWORD`, todos tienen que volver a entrar.

## 🙏 Créditos

- Sprites animados de Pokémon: [PokeAPI/sprites](https://github.com/PokeAPI/sprites). Pokémon es marca de Nintendo, Game Freak y The Pokémon Company. Este es un **proyecto personal sin fines comerciales**. Si algún día se publica, hay que cambiar los sprites por originales (`src/sprites.js`).
- Fuentes: [Press Start 2P](https://fonts.google.com/specimen/Press+Start+2P) y [VT323](https://fonts.google.com/specimen/VT323).

<div align="center">

Hecho con 💜 para guardar recuerdos.

</div>
