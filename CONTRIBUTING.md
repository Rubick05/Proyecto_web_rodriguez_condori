# Guía de Contribución

Esta guía explica cómo trabajamos en equipo en el proyecto para mantener el historial ordenado y el código estable.

## 1. Preparar el entorno

```bash
git clone https://github.com/Rubick05/Proyecto_web_rodriguez_condori.git
cd Proyecto_web_rodriguez_condori
npm ci
cp .env.example .env.local   # solo si vas a usar el modo nube
```

Requisitos: Node.js 20.19 o superior (recomendado 22 LTS). Más detalles en las secciones "Instalacion" y "Comandos y pruebas" del [README](README.md).

## 2. Flujo de trabajo con ramas

`main` contiene siempre una versión que compila y pasa las pruebas. **No se trabaja directo sobre `main`**.

1. Actualiza tu copia local:
   ```bash
   git switch main
   git pull origin main
   ```
2. Crea una rama para cada cambio:
   ```bash
   git switch -c tipo/descripcion-corta
   ```
3. Haz commits pequeños y enfocados (ver sección 3).
4. Antes de subir, verifica que todo pasa:
   ```bash
   npm run lint
   npm test
   npm run build
   ```
5. Sube la rama y abre un Pull Request hacia `main`:
   ```bash
   git push -u origin tipo/descripcion-corta
   ```
6. El otro integrante revisa el Pull Request. Se fusiona cuando GitHub Actions está en verde y hay aprobación.

### Nombres de ramas

| Prefijo | Uso | Ejemplo |
| :--- | :--- | :--- |
| `feat/` | Nueva funcionalidad | `feat/autoguardado` |
| `fix/` | Corrección de errores | `fix/transaccion-indexeddb` |
| `docs/` | Documentación | `docs/guia-de-instalacion` |
| `test/` | Pruebas nuevas o corregidas | `test/editor-view` |
| `refactor/` | Reorganizar código sin cambiar comportamiento | `refactor/dividir-editor-view` |
| `chore/` | Mantenimiento, dependencias, limpieza | `chore/limpiar-plantilla-vite` |
| `ci/` | Integración continua | `ci/pruebas-automaticas` |

## 3. Mensajes de commit

Usamos [Conventional Commits](https://www.conventionalcommits.org/es/) **en español**, en minúsculas y en modo imperativo:

```
tipo: descripcion corta de que hace el cambio

Cuerpo opcional explicando por que se hizo el cambio
y cualquier detalle importante.
```

Ejemplos reales del proyecto:

```
feat: implementar carga de JSON, descarga directa de PDF e impresion completa de slides
fix: solucionar desbordamiento de titulos multiline y agregar edicion de autor en editor
docs: generar presentacion maestra PPTX y archivo JSON de fases del proyecto
```

## 4. Convenciones de código

- **Arquitectura limpia**: respeta las capas (`models` → `controllers` → `views`, con `infrastructure` implementando los puertos de `models/ports`). Las vistas no deben importar adaptadores de infraestructura directamente, salvo en `App.tsx`, que es el punto de composición.
- **TypeScript estricto**: evita `any`; tipa props, retornos de hooks y contratos.
- **Nombres descriptivos** en variables y funciones.
- **Pruebas**: toda lógica nueva en controladores, modelos, utilidades o adaptadores debe venir con su prueba en `src/tests/`.
- **Secretos**: nunca subas `.env.local` ni llaves de API. Las variables con prefijo `VITE_` son públicas.

## 5. Checklist del Pull Request

- [ ] La rama parte de un `main` actualizado
- [ ] `npm run lint`, `npm test` y `npm run build` pasan
- [ ] Se agregaron o actualizaron pruebas si cambió la lógica
- [ ] Se actualizó el README si cambió la instalación, los comandos o las variables de entorno
- [ ] El título del PR sigue el formato de Conventional Commits
