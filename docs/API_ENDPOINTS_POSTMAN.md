# Documentación de Endpoints REST y Guía de Pruebas con Postman

Todos los endpoints del backend están definidos en [`server/index.ts`](../server/index.ts) y expuestos en Vercel mediante [`api/index.ts`](../api/index.ts) y [`vercel.json`](../vercel.json).

- **URL Base Local:** `http://localhost:3001` (o `http://localhost:5173` vía proxy de Vite, ejecutando `npm run dev:full`).
- **URL Base Producción (Vercel):** `https://proyecto-web-rodriguez-condori.vercel.app`
- **Autenticación:** Basada en cookie `HttpOnly` llamada `slides_session` (JWT firmado con expiración de 7 días).

---

## 1. Resumen de Endpoints

### A. Salud del Servidor
| Método | Ruta | Auth | Descripción |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Verifica que el API esté activo y si **Neon** (`neonConfigured`) y **Cloudinary** (`cloudinaryConfigured`) tienen sus variables configuradas. |

---

### B. Autenticación y Cuenta (Neon + Resend)
| Método | Ruta | Auth | Body / Parámetros | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/auth/me` | Opcional | — | Devuelve `{ user }` si hay sesión activa o `{ user: null }` si es invitado. |
| `POST` | `/api/auth/register` | No | `{ "name", "email", "password" }` | Registra un usuario en Neon (contraseña ≥ 6 caracteres), crea cookie `slides_session` y envía correo de verificación con Resend. |
| `POST` | `/api/auth/login` | No | `{ "email", "password" }` | Valida credenciales en Neon y emite la cookie `slides_session`. |
| `POST` | `/api/auth/verify-email` | No | `{ "token" }` | Marca `email_verified = true` usando el token recibido por correo. |
| `POST` | `/api/auth/resend-verification` | **Sí** | — | Genera y reenvía un nuevo enlace de verificación al correo del usuario autenticado. |
| `POST` | `/api/auth/forgot-password` | No | `{ "email" }` | Genera un token de 30 min y envía enlace de recuperación por correo (si existe la cuenta). |
| `POST` | `/api/auth/reset-password` | No | `{ "token", "newPassword" }` | Actualiza la contraseña en Neon usando el token de recuperación. |
| `POST` | `/api/auth/logout` | No | — | Elimina la cookie de sesión `slides_session`. |

---

### C. Proyectos / Presentaciones (Neon PostgreSQL)
*Todos requieren cookie de sesión activa (`401` si no has iniciado sesión).*

| Método | Ruta | Auth | Body / Parámetros | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `GET` | `/api/projects` | **Sí** | — | Lista todas las presentaciones del usuario ordenadas por última actualización. |
| `GET` | `/api/projects/:id` | **Sí** | Param `:id` | Obtiene una presentación específica por su ID. |
| `PUT` | `/api/projects/:id` | **Sí** | `{ "title", "author", "description", "slides", "createdAt", "updatedAt" }` | Crea o actualiza (UPSERT) una presentación y todas sus diapositivas (`JSONB`) en Neon. |
| `DELETE` | `/api/projects/:id` | **Sí** | Param `:id` | Elimina una presentación perteneciente al usuario autenticado. |

---

### D. Multimedia: Fotos y Videos (Cloudinary + Neon)
*Todos requieren cookie de sesión activa (`401` si no has iniciado sesión).*

| Método | Ruta | Auth | Body / Parámetros | Descripción |
| :--- | :--- | :---: | :--- | :--- |
| `POST` | `/api/media/sign` | **Sí** | — | Genera `timestamp`, `signature`, `folder`, `apiKey` y `cloudName` para subir directo a Cloudinary sin exponer secretos. |
| `GET` | `/api/media` | **Sí** | — | Lista las últimas 50 fotos y videos registrados en la biblioteca personal (`media_assets`). |
| `POST` | `/api/media` | **Sí** | `{ "publicId", "url", "resourceType", "format", "width", "height", "bytes" }` | Registra en Neon un archivo ya subido a Cloudinary (`resourceType`: `"image"` o `"video"`). |

---

## 2. Cómo Probar Todo Paso a Paso en Postman

### Paso 1: Configurar variable de entorno en Postman
1. Crea un **Environment** en Postman llamado `Presentaciones` con una variable:
   - `baseUrl` = `http://localhost:3001` *(o en producción `https://proyecto-web-rodriguez-condori.vercel.app`)*.
2. **Importante sobre cookies:** Postman guarda automáticamente las cookies `HttpOnly` que devuelve `/api/auth/login` o `/api/auth/register` en su **Cookie Jar** para el mismo dominio. No necesitas copiar el token manualmente.

### Paso 2: Orden recomendado de pruebas

1. **Verificar salud del servidor:**
   - `GET {{baseUrl}}/api/health`
   - **Esperado (`200 OK`):** `{"ok": true, "neonConfigured": true, "cloudinaryConfigured": true}`.

2. **Registrar o iniciar sesión:**
   - `POST {{baseUrl}}/api/auth/register` *(Headers: `Content-Type: application/json`)*
   - **Body (raw JSON):**
     ```json
     {
       "name": "Prueba Postman",
       "email": "prueba.postman@ejemplo.com",
       "password": "Password123!"
     }
     ```
   - **Esperado (`201 Created`):** Devuelve `{ "user": { ... }, "verificationEmailSent": true/false }` y guarda la cookie `slides_session` en Postman.
   - *(Si ya creaste la cuenta, usa `POST {{baseUrl}}/api/auth/login` con `email` y `password`)*.

3. **Confirmar sesión actual:**
   - `GET {{baseUrl}}/api/auth/me`
   - **Esperado (`200 OK`):** Devuelve los datos de tu usuario (si no enviara cookie, devolvería `{"user": null}`).

4. **Guardar un proyecto en Neon:**
   - `PUT {{baseUrl}}/api/projects/demo-postman-1`
   - **Body (raw JSON):**
     ```json
     {
       "title": "Presentación desde Postman",
       "author": "Prueba Postman",
       "description": "Prueba de API REST",
       "slides": [
         {
           "id": "slide-1",
           "title": "Diapositiva 1",
           "layout": "text-only",
           "content": "Contenido guardado vía Postman en Neon",
           "order": 0
         }
       ]
     }
     ```
   - **Esperado (`200 OK`):** `{"ok": true}`.

5. **Listar y consultar el proyecto guardado:**
   - `GET {{baseUrl}}/api/projects` -> Debe incluir `"demo-postman-1"`.
   - `GET {{baseUrl}}/api/projects/demo-postman-1` -> Devuelve el proyecto completo.

6. **Probar firma de Cloudinary y biblioteca multimedia:**
   - `POST {{baseUrl}}/api/media/sign`
   - **Esperado (`200 OK`):** Devuelve `timestamp`, `signature`, `folder`, `apiKey` y `cloudName`.
   - `GET {{baseUrl}}/api/media` -> Lista tus fotos y videos guardados.

7. **Limpiar datos de prueba y cerrar sesión:**
   - `DELETE {{baseUrl}}/api/projects/demo-postman-1` -> `{"ok": true}`.
   - `POST {{baseUrl}}/api/auth/logout` -> `{"ok": true}` (después de esto, `GET /api/projects` debe responder `401 Unauthorized`).
