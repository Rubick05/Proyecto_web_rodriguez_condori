# Aplicación Web de Presentaciones y Diapositivas (React + TypeScript)

Aplicación web moderna e interactiva para la creación, edición, proyección e importación/exportación de diapositivas en vivo, construida con **React 19**, **TypeScript**, **Tailwind CSS**, **Vitest (TDD)** y **Clean Architecture (Puertos y Adaptadores)**.

---

## 🏛️ Arquitectura del Sistema

El proyecto sigue rigurosamente los principios de **Inversión de Dependencias (DIP)** y separación de responsabilidades:

```
src/
├── models/              # Capa Model (Dominio puro): Contratos de datos (Slide, Project)
│   └── ports/           # Interfaces de Inversión de Dependencias (IProjectRepository, IExporter)
├── infrastructure/      # Capa Infrastructure: Adaptadores concretos
│   ├── IndexedDbProjectRepository.ts    # Persistencia local asíncrona
│   ├── HttpMicroserviceRepository.ts    # Conexión futura a microservicios en la nube
│   ├── PdfPresentationExporter.ts       # Exportador directo a PDF vectorial 16:9
│   ├── HtmlPresentationExporter.ts      # Exportador HTML standalone offline + PDF Print
│   └── JsonProjectExporter.ts          # Exportador de respaldo estructurado JSON
├── controllers/         # Capa Controller: Lógica de negocio y estado reactivo (Hooks)
│   ├── useSlideController.ts            # Navegación, mutación, layouts y ordenamiento
│   └── useProjectController.ts          # Persistencia, importación JSON y metadatos
├── views/               # Capa View: Componentes visuales y layouts
│   ├── App.tsx                          # Orquestador principal de vistas
│   ├── containers/
│   │   ├── EditorView.tsx               # Interfaz de edición, sidebar, importación y notas
│   │   └── PresentationView.tsx         # Proyección inmersiva a pantalla completa
│   └── components/
│       ├── SlideRenderer.tsx            # Despachador polimórfico de layouts
│       ├── HeaderFooter.tsx             # Envoltorio gráfico con numeración y metadatos
│       ├── FormattingToolbar.tsx        # Barra flotante de tipografía (fuente, tamaño, B, I, alineación)
│       ├── InteractiveCanvasImage.tsx   # Imagen interactiva con drag, resize y subida local
│       ├── LayoutTextOnly.tsx           # Layout 1: Enfoque tipográfico y narrativo
│       ├── LayoutImageOnly.tsx          # Layout 2: Impacto visual y pie de foto interactivo
│       └── LayoutTextAndImage.tsx       # Layout 3: Doble columna con imagen interactiva
├── utils/               # Utilidades de descarga cliente, tipografía y matemáticas de canvas
│   ├── fileDownloader.ts                # Disparador de descarga de blobs/archivos
│   ├── typographyStyles.ts              # Mapeo tipográfico reactivo a clases Tailwind
│   └── canvasMath.ts                    # Fórmulas de contención estricta al 100% del canvas
└── tests/               # Pruebas Unitarias automatizadas (TDD)
    ├── models.test.ts                   # Validación de entidades y factorías
    ├── canvasMath.test.ts               # Validación de matemáticas de contención 16:9
    ├── IndexedDbRepository.test.ts      # Persistencia CRUD en IndexedDB
    ├── useSlideController.test.ts       # Lógica del controlador de diapositivas
    ├── useProjectController.test.ts     # Importación y persistencia de proyectos
    ├── cloudSync.test.ts                # Repositorio híbrido y sincronización con el API
    └── exporters.test.ts                # Adaptadores de exportación HTML, PDF y JSON
```

---

## ☁️ Backend y API REST (Modo Nube)

Además del modo local con IndexedDB, el proyecto incluye un API en **Express 5** que permite iniciar sesión con correo y contraseña y sincronizar presentaciones y archivos multimedia en la nube.

```
server/
├── index.ts     # Rutas del API (auth, proyectos y multimedia)
├── auth.ts      # Sesiones con cookies JWT firmadas (jose) y middleware requireAuth
├── db.ts        # Cliente de Neon PostgreSQL
└── email.ts     # Envío de correos con Resend
api/index.ts     # Punto de entrada serverless para Vercel (reutiliza server/index.ts)
db/schema.sql    # Tablas users, auth_tokens, projects y media_assets
```

| Método | Ruta | Sesión | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | — | Estado del servidor |
| `GET` | `/api/auth/me` | — | Usuario de la sesión actual |
| `POST` | `/api/auth/register` | — | Registro con nombre, correo y contraseña |
| `POST` | `/api/auth/login` | — | Inicio de sesión |
| `POST` | `/api/auth/logout` | — | Cierre de sesión |
| `POST` | `/api/auth/verify-email` | — | Verificación de correo con token |
| `POST` | `/api/auth/resend-verification` | ✅ | Reenvío del correo de verificación |
| `POST` | `/api/auth/forgot-password` | — | Solicitud de recuperación de contraseña |
| `POST` | `/api/auth/reset-password` | — | Cambio de contraseña con token |
| `GET` | `/api/projects` | ✅ | Lista los proyectos del usuario |
| `GET` | `/api/projects/:id` | ✅ | Obtiene un proyecto |
| `PUT` | `/api/projects/:id` | ✅ | Crea o actualiza un proyecto |
| `DELETE` | `/api/projects/:id` | ✅ | Elimina un proyecto |
| `POST` | `/api/media/sign` | ✅ | Firma una subida directa a Cloudinary |
| `GET` | `/api/media` | ✅ | Biblioteca multimedia del usuario |
| `POST` | `/api/media` | ✅ | Registra un archivo subido |

`HybridProjectRepository` decide dónde guardar: en la nube cuando hay sesión iniciada y en IndexedDB cuando no.

### Despliegue en Vercel

1. Importar el repositorio en Vercel (detecta Vite automáticamente: `npm run build`, salida `dist/`).
2. Cargar las variables de entorno de `.env.example` en **Settings → Environment Variables**.
3. `vercel.json` redirige `/api/*` a la función serverless `api/index.ts`, así frontend y API comparten dominio.

---

## 🚀 Estado de Avance por Fases

| Fase | Entregable | Estado |
| :--- | :--- | :---: |
| **Fase 1: Setup y Modelos** | Configuración (Vite, React 19, TS, Tailwind CSS, Vitest) + Entidades de Dominio (`Slide`, `Project`) y contratos (`IProjectRepository`, `IExporter`). | ✅ **Completado** |
| **Fase 2: TDD + IndexedDB + Controllers** | Pruebas TDD + `IndexedDbProjectRepository` + `HttpMicroserviceRepository` + Hooks de estado (`useSlideController`, `useProjectController`). | ✅ **Completado** |
| **Fase 3: Componentes UI y Layouts** | `SlideRenderer`, `HeaderFooter`, 3 layouts (`TextOnly`, `ImageOnly`, `TextAndImage`), `EditorView`, `PresentationView` y notas privadas del orador. | ✅ **Completado** |
| **Fase 4: Exportación, Importación y PDF** | `PdfPresentationExporter`, `HtmlPresentationExporter`, `JsonProjectExporter`, importador JSON completo, impresión de todas las diapositivas y 21 pruebas TDD. | ✅ **Completado** |
| **Mejoras UX: Tipografía e Imágenes en Canvas** | Barra flotante de estilo de fuente (Sans/Serif/Mono), tamaño (sm..xl), negrita, cursiva y alineación. Carga de imágenes locales desde PC (Base64 offline) y manipulación interactiva (Drag & Resize) con contención estricta al 100% del canvas 16:9. | ✅ **Completado** |

---

## 🎨 Tipografía Personalizada y Manipulación de Imágenes en Canvas

1. **Barra Flotante de Formato Tipográfico**:
   - Selector de Familia Tipográfica: Moderna (`Sans`), Editorial (`Serif`) y Técnica (`Mono`).
   - Escala de Tamaños Proporcionales: `sm`, `md`, `lg`, `xl`.
   - Modificadores Rápidos: **Negrita** (`B`) y *Cursiva* (`I`).
   - Alineación de Texto: Izquierda, Centro y Derecha.
   - Aplica de forma reactiva al título, subtítulo y contenido de la diapositiva activa, persistiendo en IndexedDB y reflejándose en exportaciones HTML y PDF.

2. **Carga de Imágenes Locales (Offline-First)**:
   - Permite subir fotos directamente desde la computadora mediante selector de archivos y lectura con `FileReader` a Base64 Data URI.
   - La imagen queda almacenada directamente en IndexedDB, eliminando la dependencia de servidores externos de alojamiento o riesgos de enlaces rotos (CORS).
   - Incluye soporte alternativo para URLs externas en línea y botón de eliminación rápida.

3. **Manipulación Interactiva en Canvas (16:9)**:
   - **Arrastrar y Mover (Drag & Drop)** con Pointer Events reactivos.
   - **Redimensionamiento en Tiempo Real (Corner Handle)** desde el tirador de la esquina inferior derecha.
   - **Contención Matemática Estricta**: Mediante las funciones de cálculo `clampPosition` y `clampWidth`, la imagen nunca puede salirse de los márgenes del canvas ni desbordar la proporción 16:9.

---

## 🧪 Pruebas Unitarias (TDD)

El proyecto cuenta con pruebas automatizadas en **Vitest** (entorno `jsdom` con `fake-indexeddb`), organizadas por capa:

| Archivo | Qué valida |
| :--- | :--- |
| `models.test.ts` | Factorías de dominio y marcas de tiempo |
| `canvasMath.test.ts` | Contención de imágenes dentro del canvas 16:9 |
| `IndexedDbRepository.test.ts` | CRUD en IndexedDB |
| `cloudSync.test.ts` | Repositorio híbrido y sincronización con el API |
| `useSlideController.test.ts` | Navegación, alta, borrado y reordenamiento de diapositivas |
| `useProjectController.test.ts` | Importación JSON y persistencia del proyecto |
| `exporters.test.ts` | Exportadores HTML, PDF y JSON, impresión y sanitización XSS |

Todas las pruebas se ejecutan también en GitHub Actions en cada push y pull request.

```bash
# Ejecutar todas las pruebas unitarias
npm test

# Modo observador (watch)
npm run test:watch
```

---

## 🛠️ Ejecución Local y Compilación

### Requisitos previos

| Herramienta | Versión | Uso |
| :--- | :--- | :--- |
| **Node.js** | 20.19 o superior (recomendado 22 LTS) | Requerido por Vite 8 y el servidor Express |
| **npm** | 10 o superior | Incluido con Node.js |
| **Python** (opcional) | 3.10 o superior + `python-pptx` | Solo para regenerar la presentación PPTX |

Cuentas externas (solo si se usa el modo nube con inicio de sesión):
[Neon](https://neon.tech) (PostgreSQL), [Cloudinary](https://cloudinary.com) (fotos y videos) y, opcionalmente, [Resend](https://resend.com) (correos de verificación y recuperación).

> Sin estas cuentas la aplicación funciona igual en **modo local (offline)**, guardando en IndexedDB.

### Variables de entorno

```bash
cp .env.example .env.local
```

Completa `.env.local` con tus llaves. El archivo está ignorado por Git y **nunca debe subirse al repositorio**.

| Variable | Dónde se usa | Descripción |
| :--- | :--- | :--- |
| `VITE_GOOGLE_CLIENT_ID` | Frontend | Reservada para Google OAuth (actualmente no se usa) |
| `VITE_CLOUDINARY_CLOUD_NAME` | Frontend | Nombre público de la nube de Cloudinary |
| `DATABASE_URL` | Backend | Cadena de conexión de Neon PostgreSQL |
| `GOOGLE_CLIENT_ID` | Backend | Reservada para Google OAuth (actualmente no se usa) |
| `SESSION_SECRET` | Backend | Clave aleatoria de 32 caracteres o más para firmar las cookies de sesión |
| `CLOUDINARY_CLOUD_NAME` / `CLOUDINARY_API_KEY` / `CLOUDINARY_API_SECRET` | Backend | Credenciales privadas de Cloudinary |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` | Backend (opcional) | Envío real de correos |
| `API_PORT` | Backend (opcional) | Puerto del API local, por defecto `3001` |

> Las variables con prefijo `VITE_` quedan visibles en el navegador: nunca pongas secretos en ellas.

### Base de datos

Crea las tablas (`users`, `auth_tokens`, `projects`, `media_assets`) definidas en `db/schema.sql`:

```bash
npx tsx scripts/push-schema.ts
```

### Comandos

```bash
# Instalar dependencias (respetando package-lock.json)
npm ci

# Solo frontend (modo local con IndexedDB) → http://localhost:5173
npm run dev

# Frontend + API Express juntos (modo nube) → API en http://localhost:3001
npm run dev:full

# Solo el API Express con recarga automática
npm run server

# Revisar estilo de código con oxlint
npm run lint

# Pruebas unitarias
npm test

# Compilación para producción (TypeScript + Vite) → carpeta dist/
npm run build

# Previsualizar la compilación de producción
npm run preview
```

En desarrollo, Vite redirige las peticiones `/api/*` al servidor de `localhost:3001` (ver `vite.config.ts`).

### Scripts auxiliares (`scripts/`)

| Script | Comando | Descripción |
| :--- | :--- | :--- |
| `push-schema.ts` | `npx tsx scripts/push-schema.ts` | Aplica `db/schema.sql` en la base de datos de Neon |
| `e2e-verify.ts` | `npx tsx scripts/e2e-verify.ts` | Levanta el API y verifica el flujo completo contra la base de datos real |
| `generate_pptx.py` | `python3 scripts/generate_pptx.py` | Genera una versión resumida de `Presentacion_Proyecto_Fases_Web.pptx` |
| `build_full_presentation.py` | `python3 scripts/build_full_presentation.py` | Genera la versión completa de `Presentacion_Proyecto_Fases_Web.pptx` |

> Los scripts de Python necesitan la librería `python-pptx`: `pip install python-pptx`. Ambos escriben el mismo archivo, así que el último que se ejecute reemplaza al anterior.

---

## 🤝 Contribuir

El flujo de ramas, el formato de commits y la checklist de Pull Requests están en [CONTRIBUTING.md](CONTRIBUTING.md).
