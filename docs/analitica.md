# Analítica y cookies

Google Analytics 4 se configura con la variable de entorno `PUBLIC_GA_ID` (formato `G-XXXXXXXXXX`).

| Entorno | Qué pasa |
| --- | --- |
| Sin `PUBLIC_GA_ID` | No se mide y no sale el aviso de cookies. |
| Producción con `PUBLIC_GA_ID` | Sale el aviso. Analytics se descarga solo si el visitante acepta. |
| Preview de Vercel | Sale el aviso para revisarlo, pero nunca se mide, aunque la variable exista. |
| Valor con otro formato (p. ej. `GTM-…`) | El build falla y explica el motivo. |

La variable se lee en el build: después de crearla o cambiarla en Vercel hay que volver a desplegar.

## Consentimiento

- La decisión se guarda en el navegador (`localStorage`, clave `kt-cookies`) y se vuelve a pedir a los 12 meses.
- El enlace "Cookies" del pie lleva a `/politica-de-cookies/`, donde el botón "Cambiar mi decisión" vuelve a abrir el aviso. Al rechazar, se deja de medir y se borran las cookies `_ga`.
- Las señales de publicidad y personalización están siempre desactivadas.
- Quien rechaza o no responde no aparece en Analytics, así que las cifras son menores que las visitas reales.

## Eventos de conversión

| Evento | Cuándo se envía | `ubicacion` |
| --- | --- | --- |
| `agendar_consulta` | Clic en un botón con `data-cta="agendar-consulta"` | `menu`, `menu-movil`, `hero`, `servicios`, `cierre` |
| `clic_whatsapp` | Clic en cualquier enlace a `wa.me` | `boton-flotante`, `cierre`, `contenido` |
| `generate_lead` | El formulario se envió con éxito | `formulario` |

No se envía ningún dato del formulario. Para medir un botón nuevo, añádele `data-cta="agendar-consulta"` y `data-cta-location="nombre"`.

En Analytics, marca los tres como **eventos clave** (Administrar → Eventos) para que cuenten como conversiones. Para ver `ubicacion` en los informes, créala como dimensión personalizada de ámbito de evento.

## Archivos

- `src/content/paginas/politica-de-cookies.md`: texto de la política. Si se añade otra cookie o servicio externo, hay que declararlo ahí y poner la fecha en `updatedDate`.
- `src/lib/analytics.ts`: lee y valida el ID.
- `src/components/CookieBanner.astro`: texto y diseño del aviso.
- `src/scripts/analytics.ts`: consentimiento, carga de Analytics y eventos.
