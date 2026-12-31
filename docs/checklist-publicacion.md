# Lista de verificación para publicar la web nueva

## Antes del merge a `main`

- [ ] `npm test` y `npm run build` terminan sin errores.
- [ ] `npm run seo-check` no marca problemas en las páginas publicadas.
- [ ] Vercel → Environment Variables: `PUBLIC_GA_ID` (solo Production). `RESEND_API_KEY` y `DATABASE_URL` ya deben existir en Production.
- [ ] Opcional: `DATABASE_URL` también en Preview para probar `/preview/` ahí. Mejor una rama de Neon que la base de producción. Sin ella, la página muestra un aviso de conexión.
- [ ] En el preview de Vercel: home en móvil y escritorio, menú, `/proyectos/`, `/preview/`, aviso de cookies.
- [ ] URLs de LinkedIn e Instagram en `src/data/site.ts`, y LinkedIn del autor en `src/content/autores/asdrubal-asencio.md`.
- [ ] Schema probado en https://search.google.com/test/rich-results (ver abajo).

## Después de publicar

- [ ] `https://www.kodatech.dev/projects` llega a `/proyectos/` en un solo salto 301.
- [ ] El formulario envía y llega el correo.
- [ ] `/preview/` abre y muestra sus negocios de ejemplo.
- [ ] Analytics → Tiempo real: al aceptar las cookies aparece la visita. Marcar `agendar_consulta`, `clic_whatsapp` y `generate_lead` como eventos clave.
- [ ] Search Console → Sitemaps: enviar `https://www.kodatech.dev/sitemap-index.xml`.
- [ ] PageSpeed Insights de la home en móvil y escritorio.
- [ ] GitHub → Actions → IndexNow terminó bien.

## Sitemap

`/sitemap-index.xml` → `/sitemap-0.xml`. Contiene solo las páginas publicadas e indexables. Al publicar el primer artículo o servicio, su índice (`/blog/`, `/servicios/`) y la página del autor entran solos.

## Schema por tipo de página

`npm run schema:ejemplos -- .seo-check/schema` genera un archivo por tipo. Pega el contenido de cada uno en la pestaña «Código» del validador.

| Archivo | Schema (además de Organization y WebSite) |
| --- | --- |
| `home.html` | WebPage, ProfessionalService |
| `venezuela.html` | WebPage, ProfessionalService, FAQPage, BreadcrumbList |
| `servicio.html`, `industria.html` | WebPage, Service, FAQPage, BreadcrumbList |
| `articulo.html` | WebPage, BlogPosting, FAQPage, BreadcrumbList |
| `autor.html` | ProfilePage, Person, BreadcrumbList |

## Redirecciones 301 (`vercel.json`)

| Origen | Destino |
| --- | --- |
| `/projects`, `/projects/` | `/proyectos/` |
| Cualquier URL sin barra final, salvo `/api/` y archivos | La misma URL con barra |

`kodatech.dev` → `www.kodatech.dev` (308) se configura en Vercel → Domains.
