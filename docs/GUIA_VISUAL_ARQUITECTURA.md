# Guia Visual de Arquitectura, Flujos y Algoritmos (SlidesApp)

Documento explicativo pensado para exponer y entender como funciona la aplicacion web sin necesidad de conocimientos previos de programacion.

---

## 1. Las 5 cosas mas destacables del proyecto

1. **Funciona con o sin internet (Modo Hibrido Offline + Nube):**
   - Si entras sin cuenta o sin internet, todo se guarda al instante en tu propio navegador (*IndexedDB*). Si inicias sesion, la aplicacion sincroniza automaticamente tu trabajo en la nube (*Neon PostgreSQL*) y te permite instalar la app como programa en celular o computadora (*PWA*).

2. **Lienzo 16:9 libre con multiples capas e iconos:**
   - En el editor puedes agregar cuantas imagenes, videos e iconos vectoriales necesites, cambiar cual va adelante o atras (`zIndex`), e incluso dejar partes fuera del borde al acomodarlas. Al pasar a **Presentar** o **Exportar HTML**, todo lo que sobresale se recorta exactamente al recuadro 16:9.

3. **Formato de texto preciso (por bloque o palabra elegida):**
   - El editor distingue entre el bloque de **Titulo**, el bloque de **Texto** y cualquier **fragmento especifico que subrayes con el mouse**, permitiendo dar fuente, tamano o negrita distinta a una sola palabra sin alterar el resto.

4. **Subida multimedia directa y segura (Fotos y Videos):**
   - Los archivos pesados no saturan el servidor principal. La aplicacion solicita una firma criptografica temporal al backend y sube la foto o video directamente hacia *Cloudinary*, guardando luego su enlace en tu biblioteca personal en *Neon*.

5. **Arquitectura modular desacoplada y exportacion fiel:**
   - El sistema separa lo visual de donde se guardan los datos (*Puertos y Adaptadores*). Por eso puede exportar un archivo `.html` totalmente autonomo (incluyendo iconos SVG vectoriales, estilos y reproductor propio), un `.pdf` apaisado 16:9 o un respaldo `.json`, respaldado por 36 pruebas automatizadas y cabeceras de seguridad HTTP.

---

## 2. Como esta organizada la aplicacion (Arquitectura)

Para entender la arquitectura como si fuera un **restaurante**:
- La **Vista** es el salon donde el cliente interactua (botones, diapositivas, miniaturas).
- Los **Controladores** son los meseros que coordinan cada orden sin cocinar ni ir al almacen.
- Los **Adaptadores (Infraestructura)** son las herramientas concretas: guardar en la mesa local (*IndexedDB*), enviar a la nube (*API REST*), o empacar para llevar (*Exportadores HTML/PDF/JSON*).
- El **Servidor Backend** es la cocina segura en la nube que verifica llaves, contraseñas y permisos antes de tocar la base de datos.

```mermaid
flowchart TB
    U["Usuario en Navegador o App Instalada (PWA)"] --> V

    subgraph Frontend["Aplicacion Web (React + TypeScript)"]
        V["Capa Vista: Editor, Lienzo 16:9, Miniaturas y Proyector"]
        C["Capa Controladores: Coordinan diapositivas, sesion y autoguardado"]
        P["Puertos / Contratos: Reglas abstractas de guardado y exportacion"]
        A1["Adaptador Local: IndexedDB en el navegador"]
        A2["Adaptador Nube: Cliente HTTP REST"]
        A3["Adaptadores de Exportacion: HTML autonomo, PDF 16:9 y JSON"]
        A4["Adaptador Multimedia: Subida directa firmada"]

        V --> C
        C --> P
        P --> A1
        P --> A2
        P --> A3
        C --> A4
    end

    subgraph Backend["Servidor Seguro (Express en Vercel / Docker)"]
        API["API REST: Rutas de Auth, Proyectos y Firma Multimedia"]
    end

    subgraph Nube["Servicios Externos"]
        DB["Neon PostgreSQL: Usuarios, tokens, proyectos y biblioteca"]
        CL["Cloudinary: Almacenamiento de fotos y videos"]
        RS["Resend: Envio de correos de verificacion y recuperacion"]
    end

    A2 -- "Peticiones seguras con Cookie HttpOnly" --> API
    A4 -- "1. Pide firma temporal" --> API
    A4 -- "2. Sube foto o video directo" --> CL
    API --> DB
    API --> RS
```

---

## 3. Flujo principal de funcionamiento

### A. Flujo desde que entras hasta que guardas y presentas

```mermaid
flowchart LR
    E1["1. Abres SlidesApp"] --> E2{"Tienes sesion iniciada?"}
    E2 -- "No (Invitado)" --> L1["Carga proyecto desde IndexedDB local"]
    E2 -- "Si (Usuario Neon)" --> L2["Carga tus proyectos desde Neon PostgreSQL"]
    L1 --> ED["2. Editas texto, capas, fotos e iconos"]
    L2 --> ED
    ED --> AS["3. Autoguardado espera 1.5s tras dejar de escribir"]
    AS --> HY{"Adaptador Hibrido"}
    HY -- "Siempre" --> SV1["Guarda copia instantanea en IndexedDB"]
    HY -- "Si hay sesion" --> SV2["Sincroniza copia en Neon via PUT /api/projects"]
    ED --> EX["4. Presentas en vivo o exportas a HTML, PDF o JSON"]
```

### B. Flujo de subida segura de fotos y videos

En lugar de enviar un video pesado a traves del servidor (lo que lo volveria lento o superaria limites de memoria), se usa un permiso firmado:

```mermaid
sequenceDiagram
    actor U as Usuario
    participant App as Editor en Navegador
    participant API as Servidor (/api/media)
    participant Cloud as Cloudinary
    participant Neon as Base de Datos Neon

    U->>App: Selecciona foto o video desde su PC
    App->>API: Solicita firma temporal (POST /api/media/sign)
    API-->>App: Devuelve firma criptografica valida por unos minutos
    App->>Cloud: Sube archivo directo mostrando barra de progreso
    Cloud-->>App: Devuelve enlace seguro (URL) y dimensiones
    App->>API: Registra enlace en la biblioteca (POST /api/media)
    API->>Neon: Guarda referencia en tabla media_assets
    App-->>U: Muestra la foto o video listo para mover en la diapositiva
```

---

## 4. Algoritmos y procesos importantes de la app

| Herramienta / Funcion | Donde vive | Como funciona internamente (en palabras simples) |
| :--- | :--- | :--- |
| **Autoguardado inteligente (Debounce)** | `src/controllers/useProjectController.ts` | Si guardaras en cada letra que escribes, la red colapsaria. El algoritmo inicia un temporizador de **1.5 segundos**: cada nueva tecla reinicia el reloj, y solo guarda cuando haces una pausa breve. |
| **Coordenadas relativas (%) y recorte por borde** | `src/utils/canvasMath.ts`, `SlideRenderer.tsx` | Las posiciones (`x`, `y`) y tamanos (`width`) no se guardan en pixeles fijos, sino en **porcentajes del recuadro 16:9**. Asi una diapositiva se ve igual en un telefono, una laptop o un proyector grande. Al editar, el recuadro permite ver lo que sobresale (`overflow-visible`); al presentar, activa una ventana de recorte (`overflow-hidden`). |
| **Miniaturas visuales en tiempo real** | `src/views/components/SlideThumbnailItem.tsx`, `CloudProjectsModal.tsx` | En vez de generar fotos pesadas de cada diapositiva, el sistema observa el ancho del panel con `ResizeObserver` y dibuja una diapositiva virtual de `960x540` encogida matematicamente con `transform: scale(...)`, usando memoria compartida (`React.memo`) para no recalcular diapositivas que no cambiaron. |
| **Formato por seleccion de texto y limpieza XSS** | `src/utils/richTextSelection.ts`, `src/utils/typographyStyles.ts` | Cuando subrayas una frase con el mouse, el algoritmo toma el rango exacto del cursor (`window.getSelection`), lo extrae de la pantalla y lo envuelve en una etiqueta `<span>` con su propia fuente o tamano. Antes de mostrarlo o exportarlo, pasa por un filtro que elimina scripts ocultos o codigo malicioso (*sanitizacion XSS*). |
| **Seguridad de contraseñas y sesiones** | `server/auth.ts`, `vercel.json` | Nunca se guardan contraseñas reales: se mezclan con un valor aleatorio (*salt*) y se transforman con el algoritmo **`scrypt`**. Al entrar, se entrega una credencial digital firmada (*JWT*) dentro de una **cookie `HttpOnly`** que el navegador protege contra lectura por scripts, acompañada de cabeceras HTTP de defensa (*CSP, HSTS, X-Frame-Options*). |
| **Exportador HTML autonomo offline** | `src/infrastructure/HtmlPresentationExporter.ts`, `iconSvgStrings.ts` | Empaqueta todas las diapositivas, estilos CSS, trazos matematicos `<svg>` de los iconos y un pequeño controlador de teclado dentro de un unico archivo `.html`. Al abrirlo en cualquier PC sin internet, funciona igual que una presentacion web completa. |
| **Cache inteligente sin bloquear el API (PWA)** | `vite.config.ts` | Al compilar, un trabajador en segundo plano (*Service Worker*) guarda la interfaz visual y las fotos de Cloudinary para abrir la app sin conexion, pero excluye explicitamente las rutas `/api/*` (`navigateFallbackDenylist`) para que las consultas de sesion y proyectos siempre vayan al servidor real. |
