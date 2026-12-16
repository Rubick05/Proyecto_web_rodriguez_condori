# SlidesApp - Aplicacion Web de Presentaciones (React + TypeScript)

Editor y proyector web de presentaciones 16:9 con funcionamiento offline (IndexedDB + PWA), sincronizacion en la nube (Neon PostgreSQL), gestion multimedia (Cloudinary), autenticacion por correo y exportacion a HTML, PDF y JSON.

**Aplicacion desplegada en Web:** https://proyecto-web-rodriguez-condori.vercel.app/

**Video explicando el proyecto (5 min):** [Ver en Google Drive](https://drive.google.com/file/d/13TbqBz3erfGXrOiganAa9xnHB-QWEHBO/view?usp=sharing) - comunicacion entre Frontend, Backend y Base de datos, inicio de sesion y guardado de proyectos.

---

## Caracteristicas principales

- **Editor de diapositivas 16:9:** Layouts de texto, imagen completa y dividido con barra secundaria de formato por bloque o por seleccion parcial de texto.
- **Capas libres e iconos:** Insercion multiple de imagenes, videos e iconos vectoriales con arrastre, redimensionamiento, capas (`zIndex`) y recorte automatico en presentacion.
- **Vistas previas en vivo:** Panel lateral izquierdo con miniaturas reales escaladas de cada diapositiva.
- **Gestor multi-proyecto:** Galeria visual ("Mis Presentaciones") con busqueda, ordenamiento, renombrado en linea y duplicacion de proyectos.
- **Persistencia hibrida:** Modo local offline en IndexedDB y sincronizacion automatica en Neon PostgreSQL al iniciar sesion.
- **PWA instalable:** Soporte para instalacion en escritorio/movil y navegacion tactil.
- **Seguridad HTTP:** Encabezados CSP, HSTS, X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy y COOP configurados en `vercel.json` y `server/index.ts`.
- **Exportacion e importacion:** Descarga en HTML offline autonomo (con capas e iconos SVG), PDF apaisado 16:9, respaldo JSON e impresion completa.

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
├── vercel.json              # Enrutamiento /api/* y cabeceras de seguridad para Vercel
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

### Opcion 2: Deploy en Web (Vercel)

La aplicacion ya se encuentra desplegada y conectada a la rama `main`:
- **URL en produccion:** https://proyecto-web-rodriguez-condori.vercel.app/
- **Verificacion del API:** https://proyecto-web-rodriguez-condori.vercel.app/api/health

`vercel.json` enruta `/api/*` hacia `api/index.ts` y aplica los encabezados de seguridad HTTP. Para replicar el despliegue en otro entorno, basta con importar el repositorio en Vercel y configurar las variables indicadas en `.env.example`.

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

- Guia de arquitectura, comunicacion y guion para video: [docs/GUIA_EXPLICACION_VIDEO.md](docs/GUIA_EXPLICACION_VIDEO.md)
- Endpoints REST y guia de pruebas en Postman: [docs/API_ENDPOINTS_POSTMAN.md](docs/API_ENDPOINTS_POSTMAN.md)
- Guia de ramas, commits y Pull Requests: [CONTRIBUTING.md](CONTRIBUTING.md)
