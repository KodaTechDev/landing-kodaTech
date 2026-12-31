# SEO en KodaTech (equivalente a Rank Math)

## Metadatos por página

Cada página pasa sus valores a `BaseLayout`. El layout los envía a `src/components/seo/SEO.astro`, que genera el `<head>` y el schema:

```astro
<BaseLayout
  type="service"                     # tipo de página → schema automático
  title="Automatización de WhatsApp | KodaTech"   # ≤ 60 caracteres
  description="…"                    # ≤ 155 caracteres
  breadcrumbs={[{ name: "Inicio", path: "/" }, { name: "Servicios", path: "/servicios/" }, …]}
  faqs={[{ question: "…", answer: "…" }]}
  dateModified={new Date("2026-12-06")}     # → og:updated_time y <lastmod> del sitemap
  image={{ src: "/og/mi-imagen.png", width: 1200, height: 630, alt: "…" }}   # opcional
  noindex                            # opcional: noindex + fuera del sitemap
>
```

| Prop | Qué genera |
| --- | --- |
| `title`, `description` | `<title>`, meta description, Open Graph y Twitter Card |
| (automático) | canonical absoluto en `https://www.kodatech.dev` |
| `noindex` / `nofollow` | meta robots (por defecto `index, follow`) |
| `image` | imagen social propia (por defecto `public/og/kodatech-og-default.png`) |
| `breadcrumbs` | schema `BreadcrumbList`; para verlas en la página usa `<Breadcrumbs items={…} />` con el mismo array |
| `faqs` | schema `FAQPage` |
| `dateModified` | `og:updated_time` y `<lastmod>` en el sitemap |

Los datos globales (nombre, teléfono, logo, redes sociales y zonas atendidas) están en `src/data/site.ts`.

## Schema por tipo de página (`type`)

| `type` | Schema (además de Organization + WebSite + WebPage) |
| --- | --- |
| `home`, `venezuela` | ProfessionalService con areaServed (Venezuela, Latinoamérica, España) |
| `service`, `industry` | Service con provider = KodaTech (prop `service`) |
| `article` | BlogPosting con author (Person), fechas e imagen (prop `article`) |
| `author` | ProfilePage + Person (prop `person`) |
| `blog`, `page` | solo los comunes |

No se genera schema de reseñas ni de estrellas sobre la propia empresa.

Para probar el schema en el validador de Google antes de publicar, ejecuta `npm run schema:ejemplos -- <carpeta>` y pega cada `.html` en la pestaña «Código» de https://search.google.com/test/rich-results.

## Revisión antes de publicar: `npm run seo-check`

Compila la web en una carpeta temporal y revisa todas las páginas, también los borradores. Para revisar solo una: `npm run seo-check -- /blog/mi-articulo/`.

| Avisa de | Detalle |
| --- | --- |
| Título | Vacío o de más de 60 caracteres. |
| Meta description | Vacía o de más de 155 caracteres. |
| H1 | Ninguno o más de uno. |
| Imágenes sin `alt` | En el texto de un artículo o servicio, un `alt` vacío también cuenta. |
| Menos de 3 enlaces internos | En artículos, servicios, industrias, herramientas y páginas de `src/content/paginas/` no cuentan el menú, las migas, los botones de contacto ni el pie. En el resto se cuenta la página completa. |
| Enlaces internos rotos | Incluye secciones (`#…`) que no existen, URLs sin barra final y enlaces de una página publicada a un borrador. |
| Sin preguntas frecuentes | En artículos, servicios, industrias y la página de Venezuela. |
| Palabra clave ausente | En el título, el H1 o la primera sección del texto. No distingue tildes ni mayúsculas, e ignora los artículos (el, la, los, un…). |

El comando falla (código 1) solo si hay problemas en páginas publicadas. Las palabras clave de la home y de Proyectos están en `STATIC_KEYWORDS`, en `scripts/seo-check.ts`; las demás salen del campo `keyword`. `/preview/` no se revisa: es una aplicación aparte con `noindex`.

## Redirecciones 301

El archivo central es **`vercel.json` → `redirects`**. El hosting es Vercel, y Vercel aplica estas redirecciones en su red (CDN) antes de servir la página. Si cambias una URL, añade las dos variantes, con barra final y sin ella:

```json
{ "source": "/url-vieja", "destination": "/url-nueva/", "statusCode": 301 },
{ "source": "/url-vieja/", "destination": "/url-nueva/", "statusCode": 301 }
```

La **última** regla de la lista es genérica: redirige con 301 cualquier URL sin barra final a la misma URL con barra (`/blog/x` → `/blog/x/`). Excluye `/api/` y los archivos con extensión. Añade siempre las redirecciones nuevas **encima** de esa regla, para que cada URL antigua llegue a la nueva en un solo salto 301.

`npm test` comprueba que todas las redirecciones sean 301, que apunten a URLs con barra final y que la regla genérica sea la última.

## Sitemap y robots.txt

- `@astrojs/sitemap` genera `/sitemap-index.xml`. Excluye las páginas `noindex`; los borradores no se generan. El `lastmod` sale de `dateModified`.
- `/robots.txt` se genera en `src/pages/robots.txt.ts`. Permite de forma explícita Googlebot, Bingbot, GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot y Google-Extended, bloquea `/api/` y enlaza el sitemap.

## IndexNow (Bing y buscadores asociados)

- La clave es el archivo `public/<clave>.txt` y se publica en `https://www.kodatech.dev/<clave>.txt`.
- `.github/workflows/indexnow.yml` se ejecuta después de cada deploy de **producción** en Vercel. Lee el sitemap publicado y envía a IndexNow solo las URLs nuevas o con `lastmod` distinto.
- Para lanzarlo a mano, usa Actions → IndexNow → Run workflow, o ejecuta `npm run indexnow -- --dry-run`, `--all` o una URL concreta.
