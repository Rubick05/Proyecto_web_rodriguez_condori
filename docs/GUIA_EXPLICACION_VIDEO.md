# Guia Completa de Arquitectura, Comunicacion y Guion para Video (SlidesApp)

Documento de referencia para explicar de forma clara, sencilla y completa como funciona **SlidesApp**, que tecnologias utiliza, como estan organizadas sus carpetas y como se comunican el Frontend, el Backend y las Bases de Datos. Pensado tanto para estudio como para grabar la presentacion en video (menos de 5 minutos).

---

## 1. Preparacion antes de grabar el video

1. Abre la aplicacion desplegada en el navegador: `https://proyecto-web-rodriguez-condori.vercel.app/`
2. Abre las herramientas de desarrollo en Chrome/Edge (**F12**), entra en la pestaña **Network (Red)** y activa el filtro **Fetch/XHR** para que en pantalla se vean en vivo las peticiones entre Frontend y Backend.
3. Ten abierto el editor de codigo (VS Code) mostrando la estructura de carpetas de la raiz y de `src/`.

---

## 2. Los 5 puntos mas destacables del proyecto

1. **Funciona con o sin internet (Modo Hibrido + PWA):**
   - Si alguien entra sin cuenta o sin conexion, todo se guarda localmente en el navegador (*IndexedDB*). Si inicia sesion, sincroniza automaticamente en la nube (*Neon PostgreSQL*) y permite instalar la web como aplicacion en PC o celular (*PWA*).
2. **Lienzo 16:9 libre con capas, sangrado y recorte automatico:**
   - Permite añadir multiples imagenes, videos e iconos vectoriales, elegir que capa va delante o atras (`zIndex`), e incluso sacar elementos fuera del borde al diseñar. Al pasar a **Presentar** o **Exportar HTML**, todo lo que sobresale se recorta exactamente al recuadro 16:9.
3. **Formato de texto preciso (por bloque o palabra seleccionada):**
   - Desde la barra secundaria oscura se puede cambiar fuente, tamaño, negrita o alineacion solo al **Titulo**, solo al **Texto**, o unicamente a una palabra/frase subrayada con el mouse.
4. **Subida multimedia directa y segura (Fotos y Videos):**
   - Los archivos pesados no pasan a traves del servidor (evitando saturarlo). El backend entrega una firma temporal y el navegador sube la foto o video directo a *Cloudinary*, guardando el enlace en la biblioteca personal del usuario en *Neon*.
5. **Arquitectura Limpia, seguridad HTTP y exportacion fiel:**
   - Separar las pantallas visuales del almacenamiento permite cambiar de base de datos sin reescribir la interfaz, exportar un archivo `.html` autonomo (con iconos SVG y navegacion por teclado), un `.pdf` 16:9 o un respaldo `.json`, respaldado por **37 pruebas automatizadas** y cabeceras de seguridad HTTP.

---

## 3. Tecnologias y servicios utilizados

| Capa | Tecnologia / Servicio | Que hace en el proyecto |
| :--- | :--- | :--- |
| **Frontend (Interfaz)** | React 19 + TypeScript + Tailwind CSS + Vite | Dibuja el editor, miniaturas en vivo, gestor de proyectos y proyector tactil. |
| **Aplicacion Instalable** | `vite-plugin-pwa` (Service Worker) | Permite instalar la web en Windows/Android/iOS y usar la interfaz offline sin interceptar `/api/*`. |
| **Backend (API REST)** | Node.js + Express 5 (`server/index.ts`) | Valida contraseñas, emite cookies de sesion, protege rutas y firma subidas a Cloudinary. |
| **Despliegue Web y Linux** | Vercel (`api/index.ts`) + Docker | Vercel ejecuta frontend + backend serverless en produccion; Docker permite levantar todo local en Linux. |
| **Base de Datos Local** | IndexedDB (`IndexedDbProjectRepository.ts`) | Almacena proyectos en el propio navegador para respuesta instantanea y trabajo offline. |
| **Base de Datos en la Nube** | Neon PostgreSQL (`db/schema.sql`) | Guarda usuarios, tokens de correo, proyectos (diapositivas en `JSONB`) y biblioteca multimedia. |
| **Almacenamiento Multimedia** | Cloudinary (`CloudinaryMediaUploader.ts`) | Aloja y entrega fotos y videos subidos por cada usuario. |
| **Correos Transaccionales** | Resend (`server/email.ts`) | Envia enlaces de verificacion de correo y recuperacion de contraseña. |
| **Calidad y Pruebas** | Vitest + Testing Library + oxlint | Verifica modelos, controladores, IndexedDB, sincronizacion y exportadores (37 pruebas). |

---

## 4. Distribucion de carpetas y el porqué de cada una

### A. Carpetas principales en la raiz

- **`src/`** — Contiene todo el codigo del **Frontend** (pantallas, logica de interfaz y conexion al API). *Por qué:* separa completamente lo que corre en el navegador de lo que corre en el servidor.
- **`server/` y `api/`** — Contienen el **Backend en Express** (`index.ts`, `auth.ts`, `db.ts`, `email.ts`) y el puente serverless para Vercel (`api/index.ts`). *Por qué:* las llaves privadas (`DATABASE_URL`, `SESSION_SECRET`, `CLOUDINARY_API_SECRET`, `RESEND_API_KEY`) nunca deben llegar al navegador.
- **`db/`** — Contiene `schema.sql` con las 4 tablas de PostgreSQL (`users`, `auth_tokens`, `projects`, `media_assets`). *Por qué:* mantiene documentado y versionado el diseño de la base de datos junto al codigo.
- **`docs/` y `public/`** — Manuales de API/Postman, material demo de presentacion e iconos de la app PWA. *Por qué:* mantiene ordenada la raiz sin mezclar documentacion ni imagenes estaticas con el codigo.
- **`scripts/`** — Instalador directo para Windows (`install-windows.bat`, `install-windows.ps1`), carga de tablas (`push-schema.ts`) y pruebas E2E (`e2e-verify.ts`). *Por qué:* automatiza instalacion y mantenimiento en un lugar dedicado.
- **Archivos de configuracion (`vercel.json`, `Dockerfile`, `docker-compose.yml`, `vite.config.ts`)** — Enrutan `/api/*`, configuran cabeceras de seguridad HTTP (CSP, HSTS, X-Frame-Options) y permiten ejecutar tanto en Vercel como en Docker (Linux).

### B. Como se divide `src/` por dentro (Arquitectura Limpia)

El frontend aplica el principio de **Inversion de Dependencias (Puertos y Adaptadores)** en 4 niveles claros:

1. **`src/models/` y `src/models/ports/` (Los Planos y Contratos):**
   - Define las estructuras puras de datos (`Slide`, `Project`, `User`, `MediaAsset`) y los contratos abstractos (`IProjectRepository`, `IAuthService`, `IMediaUploader`, `IExporter`).
   - *Por qué:* establece las reglas del negocio sin depender de React, de IndexedDB ni de Neon.
2. **`src/controllers/` (El Cerebro / Coordinadores):**
   - Hooks de React (`useProjectController`, `useSlideController`, `useAuthController`, `usePwaInstall`).
   - *Por qué:* controla navegacion, autoguardado con espera (*debounce*), duplicacion de proyectos y sesion, sin escribir SQL ni codigo HTML de botones.
3. **`src/infrastructure/` (Las Herramientas Concretas):**
   - Implementa los contratos de `ports/`: `IndexedDbProjectRepository`, `HttpMicroserviceRepository`, `HybridProjectRepository`, `HttpAuthService`, `CloudinaryMediaUploader` y los exportadores (`HtmlPresentationExporter`, `PdfPresentationExporter`, `JsonProjectExporter`).
   - *Por qué:* si el dia de mañana se cambia Neon por otra base de datos, solo se modifica un archivo aqui y las pantallas siguen intactas.
4. **`src/views/`, `src/utils/` y `src/tests/` (La Pantalla, Apoyo y Pruebas):**
   - `views/` contiene `EditorView`, `PresentationView`, `SlideRenderer`, miniaturas en vivo (`SlideThumbnailItem`) y el gestor de proyectos (`CloudProjectsModal`).
   - `utils/` agrupa calculos porcentuales (`canvasMath.ts`), seleccion parcial de texto (`richTextSelection.ts`) e iconos SVG offline.
   - `tests/` contiene las 9 suites (37 pruebas) en Vitest que validan cada capa.

---

## 5. Como se comunican Frontend, Backend y Base de Datos

```mermaid
flowchart LR
    FE["Frontend (src/): React + TypeScript"]
    IDB["IndexedDB (Navegador - Local)"]
    BE["Backend (server/ + api/): Express REST"]
    DB["Neon PostgreSQL (Nube)"]
    CL["Cloudinary (Fotos y Videos)"]
    RS["Resend (Correos)"]

    FE -- "1. Guarda al instante offline" --> IDB
    FE -- "2. Peticiones fetch con Cookie HttpOnly" --> BE
    BE -- "3. Consultas SQL (users, projects, media_assets)" --> DB
    FE -- "4. Subida directa con firma temporal" --> CL
    BE -- "5. Envia verificacion / recuperacion" --> RS
```

### Flujo 1: Inicio de sesion y seguridad (Cookie HttpOnly)
1. El usuario ingresa correo y contraseña en el modal de `AuthHeaderButton.tsx`.
2. `HttpAuthService` envia `POST /api/auth/login` (o `/register`) por `fetch` con `credentials: 'include'`.
3. `server/index.ts` consulta la tabla `users` en Neon y compara el hash generado con **`scrypt` + salt aleatorio** (las contraseñas nunca se guardan en texto plano).
4. Si es valido, el backend crea un token **JWT firmado (`jose`)** y lo envia en una cookie **`HttpOnly` llamada `slides_session`**. El navegador adjunta esa cookie automaticamente en cada peticion futura sin exponerla a scripts maliciosos.

### Flujo 2: Guardado hibrido y carga sin perder cambios
1. Al editar texto, mover una imagen o agregar un icono, `useProjectController` activa un reloj de espera de **1.5 segundos (*debounce*)**: cada cambio reinicia el reloj y solo guarda al hacer una pausa breve, evitando saturar la red.
2. `HybridProjectRepository` guarda primero en **IndexedDB** del navegador (en milisegundos, ordenado por fecha de modificacion `updatedAt`).
3. Si hay sesion iniciada, envia todo el objeto `Project` (incluyendo diapositivas, tipografia, html de seleccion e iconos) mediante `PUT /api/projects/:id` hacia Neon (columna `slides` de tipo `JSONB`).
4. Al recargar la pagina, `useProjectController` espera a que termine `/api/auth/me` (`authReady`) para no pedir datos antes de confirmar la sesion, y descarga los proyectos actualizados con `GET /api/projects` (espejandolos tambien en IndexedDB).
5. Al cerrar sesion o pestaña, se ejecuta un volcado inmediato de cualquier cambio pendiente antes de limpiar la cookie.

### Flujo 3: Subida directa de fotos y videos (Cloudinary)

```mermaid
sequenceDiagram
    actor U as Usuario
    participant FE as Frontend (CloudinaryMediaUploader)
    participant BE as Backend (/api/media)
    participant CL as Cloudinary
    participant DB as Neon (media_assets)

    U->>FE: Selecciona foto o video desde su PC
    FE->>BE: POST /api/media/sign (pide firma temporal)
    BE-->>FE: Devuelve signature, timestamp y cloudName
    FE->>CL: Sube archivo directo por XMLHttpRequest (con barra %)
    CL-->>FE: Devuelve URL segura y metadatos
    FE->>BE: POST /api/media (registra el recurso)
    BE->>DB: INSERT en media_assets asociado al user_id
```

---

## 6. Guion sugerido para el video (4 minutos y medio)

| Tiempo | Que mostrar en pantalla | Que explicar (ideas clave) |
| :--- | :--- | :--- |
| **0:00 – 0:55** | App abierta en Vercel (`https://proyecto-web-rodriguez-condori.vercel.app/`) | Presentar SlidesApp y nombrar las 4 piezas tecnologicas: Frontend (React + TS + Tailwind + PWA), Backend (Express en Vercel / Docker), Bases de datos (IndexedDB local + Neon PostgreSQL) y servicios (Cloudinary + Resend + Vitest). |
| **0:55 – 2:10** | Explorador de carpetas en VS Code (`db/`, `server/`, `api/`, `scripts/`, `src/`) | Explicar el porqué de la separacion: `server/` y `api/` protegen las claves privadas; `db/` versiona las tablas SQL; `src/` usa Arquitectura Limpia (`models/ports` define reglas, `controllers` coordina, `infrastructure` conecta con IndexedDB/REST/Cloudinary y `views` dibuja la interfaz). |
| **2:10 – 3:50** | Chrome **F12 -> Network (Fetch/XHR)** haciendo login, editando un slide y recargando | Mostrar en vivo `POST /api/auth/login` (cookie `HttpOnly` `slides_session`), esperar 1.5s al editar para mostrar `PUT /api/projects/:id` (autoguardado hibrido IndexedDB + Neon `JSONB`), y explicar la subida directa firmada a Cloudinary (`POST /api/media/sign`). |
| **3:50 – 4:30** | Modo Presentar, gestor "Mis Proyectos" o exportar HTML + resumen de pruebas | Destacar las capas libres con recorte 16:9, el gestor multi-proyecto, la exportacion HTML offline con iconos SVG, las cabeceras de seguridad en `vercel.json` y las 37 pruebas en Vitest. |
