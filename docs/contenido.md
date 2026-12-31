# Cómo publicar contenido

Todo el contenido vive en `src/content/` como archivos Markdown. El nombre del archivo es el slug de la URL.
El frontmatter se valida al compilar (`src/content.config.ts`): si falta un campo obligatorio, `npm run build` falla y dice cuál.

| Carpeta | URL |
| --- | --- |
| `src/content/blog/mi-articulo.md` | `/blog/mi-articulo/` |
| `src/content/servicios/mi-servicio.md` | `/servicios/mi-servicio/` |
| `src/content/servicios/mi-servicio/sub.md` | `/servicios/mi-servicio/sub/` (el padre debe existir) |
| `src/content/industrias/mi-industria.md` | `/industrias/mi-industria/` |
| `src/content/herramientas/mi-herramienta.md` | `/herramientas/mi-herramienta/` |
| `src/content/paginas/mi-pagina.md` | `/mi-pagina/` |
| `src/content/autores/nombre-apellido.md` | `/autores/nombre-apellido/` |

## Campos comunes

| Campo | Obligatorio | Uso |
| --- | --- | --- |
| `title` | sí | H1 visible de la página. |
| `seoTitle` | no | `<title>`. Por defecto: `title \| KodaTech`. Máximo 60 caracteres. |
| `description` | sí | Meta description. Máximo 155 caracteres. |
| `keyword` | sí | Palabra clave principal. Debe aparecer en el título, el H1 y la primera sección. |
| `keywords` | no | Lista de palabras clave secundarias. |
| `pubDate` | sí | Fecha de publicación, `AAAA-MM-DD`. |
| `updatedDate` | no | Fecha de la última actualización. Se muestra si es distinta de `pubDate`. |
| `author` | no (sí en el blog) | Slug del autor, p. ej. `asdrubal-asencio`. |
| `image` | no (sí en el blog) | `src` (ruta relativa a una imagen en `src/assets/`) y `alt` (obligatorio). |
| `faqs` | no | Lista de `question` / `answer`. Se muestran al final y generan el schema FAQPage. |
| `draft` | no | `true` = borrador. No se publica en producción; se ve en local y en los previews de Vercel con un aviso. |
| `noindex` | no | `true` = `noindex` y fuera del sitemap. |

## Campos por tipo

- **Blog**: `author`, `image` y `category` son obligatorios. La categoría se usa para los artículos relacionados.
- **Servicios e industrias**: `serviceType` (nombre para el schema Service; por defecto, `title`) y `order` (orden en los listados; menor va primero).
- **Herramientas**: `order`.
- **Páginas**: `type: venezuela` añade el schema ProfessionalService con las zonas que atiende KodaTech. `type: legal` quita los bloques comerciales (política de cookies).
- **Autores**: `name`, `role`, `photo`, `photoAlt`, `linkedin`, `sameAs`, `shortBio`, `description`. El cuerpo del Markdown es la biografía larga.

## Reglas del cuerpo

- No uses `#` (H1): el H1 lo pone la plantilla con `title`. El build falla si hay uno.
- Usa `##` para las secciones: forman la tabla de contenidos del artículo.
- Enlaza a otras páginas con rutas relativas que terminen en `/` (p. ej. `/servicios/automatizacion-de-whatsapp/`).

## Publicar

1. Crea el archivo con `draft: true` y revísalo en local (`npm run dev`) o en el preview de Vercel.
2. Ejecuta `npm run seo-check -- /blog/mi-articulo/` y corrige lo que marque.
3. Cambia a `draft: false`, haz commit y merge a `main`.
4. Al terminar el deploy de producción, la GitHub Action de IndexNow avisa a Bing de las URLs nuevas o cambiadas.

Ejemplos de referencia (borradores): `src/content/blog/ejemplo-como-automatizar-pedidos-por-whatsapp.md` y `src/content/servicios/automatizacion-de-whatsapp.md`.

## Imágenes y fuentes

- Las imágenes van en `src/assets/`, no en `public/`. Astro genera AVIF y WebP en varios tamaños, con `width` y `height`, y carga en diferido todas menos la principal de la página.
- El `alt` es obligatorio: en el frontmatter (`image.alt`, `photoAlt`) y en los componentes (`<Picture alt>`).
- Imágenes del landing (logo, equipo, proyectos): se importan en `src/data/team.ts` y `src/data/projects.ts` y se procesan en `src/lib/landing-images.ts`.
- Fuentes (Sora y Outfit): se configuran en `astro.config.mjs` → `fonts`. Se sirven desde el propio dominio, con `font-display: swap` y precarga.
- Si usas otro componente de `src/components/ui/`, añádelo a `content` en `tailwind.config.ts`; si no, sus estilos no se generan.
