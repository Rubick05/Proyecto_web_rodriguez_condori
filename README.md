# SlidesApp - Aplicacion Web de Presentaciones (React + TypeScript)

Editor y proyector web de presentaciones 16:9 con funcionamiento offline (IndexedDB + PWA), sincronizacion en la nube (Neon PostgreSQL), gestion multimedia (Cloudinary), autenticacion por correo y exportacion a HTML, PDF y JSON.

---

## Caracteristicas principales

- **Editor de diapositivas 16:9:** Layouts de texto, imagen completa y dividido con barra secundaria de formato por bloque o por seleccion parcial de texto.
- **Capas libres e iconos:** Insercion multiple de imagenes, videos e iconos vectoriales con arrastre, redimensionamiento, capas (`zIndex`) y recorte automatico en presentacion.
- **Vistas previas en vivo:** Panel lateral izquierdo con miniaturas reales escaladas de cada diapositiva.
- **Gestor multi-proyecto:** Galeria visual ("Mis Presentaciones") con busqueda, ordenamiento, renombrado en linea y duplicacion de proyectos.
- **Persistencia hibrida:** Modo local offline en IndexedDB y sincronizacion automatica en Neon PostgreSQL al iniciar sesion.
- **PWA instalable:** Soporte para instalacion en escritorio/movil y navegacion tactil.
- **Exportacion e importacion:** Descarga en HTML offline autonomo, PDF apaisado 16:9, respaldo JSON e impresion completa.

---

## Estructura del repositorio

```text
proyecto_web_tsx/
├── api/                     # Entrypoint serverless para Vercel (reexporta server/index.ts)
├── db/                      # Esquema SQL para Neon PostgreSQL (schema.sql)
├── docs/                    # Documentacion del API REST, guia de Postman y material demo
│   └── presentacion/        # Presentacion PPTX y respaldo JSON de ejemplo
├── public/                  # Iconos PWA y favicon
├── scripts/                 # Instalador Windows y scripts auxiliares (push-schema, e2e, pptx)
├── server/                  # Backend Express 5 (auth, proyectos, multimedia, correos Resend)
├── src/
│   ├── models/              # Entidades de dominio (Slide, Project, User, MediaAsset) y puertos
│   ├── infrastructure/      # Adaptadores (IndexedDB, Neon HTTP, Hybrid, Cloudinary, Exportadores)
│   ├── controllers/         # Hooks de estado (useProjectController, useSlideController, auth, PWA)
│   ├── views/               # Contenedores (EditorView, PresentationView) y componentes UI
│   ├── utils/               # Utilidades de tipografia, seleccion de texto, iconos SVG y descarga
│   └── tests/               # Pruebas unitarias en Vitest
├── Dockerfile               # Imagen multi-etapa para deploy local en Linux
├── docker-compose.yml       # Orquestacion del contenedor en puerto 3001
├── vercel.json              # Enrutamiento /api/* para Vercel
└── vite.config.ts           # Configuracion de Vite, PWA y Vitest
```

---

## Requisitos previos

| Herramienta | Version | Uso |
| :--- | :--- | :--- |
| Node.js | 20.19+ (recomendado 22 LTS) | Ejecucion local de frontend y backend |
| npm | 10+ | Incluido con Node.js |
| Docker + Docker Compose | Opcional | Deploy local contenerizado en Linux |
| Python + `python-pptx` | Opcional (3.10+) | Solo para regenerar archivos `.pptx` de `scripts/` |

Servicios externos (solo necesarios para el modo nube; sin ellos la app funciona localmente en IndexedDB):
- **Neon** (PostgreSQL), **Cloudinary** (fotos y videos) y **Resend** (correos de verificacion y recuperacion).

---

## Instalacion

### 1. Instalador directo en Windows

Opcion A (descarga directa sin usar Git, recomendada para revision):

1. Descarga el instalador desde el enlace permanente de `main`: [Descargar install-windows.bat](https://github.com/Rubick05/Proyecto_web_rodriguez_condori/raw/main/scripts/install-windows.bat)
2. Haz doble clic en `install-windows.bat`. El instalador descarga automaticamente la ultima version del repositorio en `%USERPROFILE%\SlidesApp`, verifica o instala Node.js LTS, instala dependencias, compila el proyecto y pregunta si deseas abrir la aplicacion.

Opcion B (si ya clonaste el repositorio):

```bat
scripts\install-windows.bat
```

### 2. Instalacion en Linux

```bash
# 1. Clonar repositorio e ingresar a la carpeta
git clone https://github.com/Rubick05/Proyecto_web_rodriguez_condori.git
cd Proyecto_web_rodriguez_condori

# 2. Instalar dependencias
npm ci

# 3. Configurar variables de entorno (opcional para modo nube)
cp .env.example .env.local

# 4. Aplicar esquema SQL en Neon (si configuraste DATABASE_URL)
npx tsx scripts/push-schema.ts

# 5a. Iniciar solo frontend en modo local (IndexedDB) -> http://localhost:5173
npm run dev

# 5b. Iniciar frontend + API Express juntos -> http://localhost:5173 (API en :3001)
npm run dev:full
```

---

## Deploy

### Opcion 1: Deploy local en Linux con Docker

Construye y levanta un contenedor con la aplicacion compilada (`dist/`) y el API Express integrados en un solo servicio:

```bash
# 1. (Opcional) Crear .env.local si usaras Neon/Cloudinary/Resend
cp .env.example .env.local

# 2. Construir y levantar en segundo plano
docker compose up --build -d

# 3. Verificar estado
docker compose logs -f
```

La aplicacion quedara disponible en `http://localhost:3001` y el endpoint de salud en `http://localhost:3001/api/health`. Para detenerla:

```bash
docker compose down
```

### Opcion 2: Deploy en Web (Vercel + Neon)

1. Ejecuta el esquema de [db/schema.sql](db/schema.sql) en tu proyecto de **Neon** (`npx tsx scripts/push-schema.ts`).
2. Importa el repositorio en **Vercel** (detecta Vite automaticamente: comando `npm run build`, salida `dist`).
3. En **Project Settings -> Environment Variables**, agrega las variables de `.env.example`:
   - `DATABASE_URL`
   - `SESSION_SECRET`
   - `CLOUDINARY_CLOUD_NAME` y `VITE_CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET`
   - `RESEND_API_KEY` y `RESEND_FROM_EMAIL` (opcional)
4. Despliega. `vercel.json` enruta `/api/*` hacia `api/index.ts`. Verifica la conexion abriendo `https://<tu-dominio>.vercel.app/api/health`.

---

## Variables de entorno

Copia `.env.example` a `.env.local` (ignorado por Git). Las variables con prefijo `VITE_` son publicas en el navegador; nunca coloques secretos en ellas.

| Variable | Ambito | Descripcion |
| :--- | :--- | :--- |
| `VITE_CLOUDINARY_CLOUD_NAME` | Frontend | Nombre publico de Cloudinary |
| `DATABASE_URL` | Backend | Cadena de conexion de Neon PostgreSQL |
| `SESSION_SECRET` | Backend | Clave aleatoria (>= 32 caracteres) para firmar cookies JWT |
| `CLOUDINARY_CLOUD_NAME` | Backend | Cloud name de Cloudinary |
| `CLOUDINARY_API_KEY` | Backend | API Key privada de Cloudinary |
| `CLOUDINARY_API_SECRET` | Backend | API Secret privado de Cloudinary |
| `RESEND_API_KEY` | Backend (opcional) | API Key de Resend para envio de correos |
| `RESEND_FROM_EMAIL` | Backend (opcional) | Remitente de correos |
| `API_PORT` | Backend (opcional) | Puerto del API en local/Docker (por defecto `3001`) |

---

## Comandos y pruebas

```bash
npm run lint        # Verificacion estatica con oxlint
npm test            # Pruebas unitarias con Vitest
npm run test:watch  # Pruebas en modo observador
npm run build       # Compilacion TypeScript + Vite + PWA en dist/
npm run preview     # Previsualizar compilacion local
```

---

## Documentacion adicional

- Endpoints REST y guia de pruebas en Postman: [docs/API_ENDPOINTS_POSTMAN.md](docs/API_ENDPOINTS_POSTMAN.md)
- Guia de ramas, commits y Pull Requests: [CONTRIBUTING.md](CONTRIBUTING.md)
