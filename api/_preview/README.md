# Preview Koda (/preview)

Página de prueba donde un negocio crea su sistema de ejemplo y lo recorre: vender, comprar, cobrar y ver reportes. Vive aparte del landing; el único enlace está en el footer ("Prueba tu negocio").

## Dónde está cada cosa

```
src/pages/preview/     página de Astro que carga la interfaz (sin el layout del landing)
src/preview/           interfaz: JS sin framework y su propio CSS, aislado del landing
api/preview.js         función de Vercel; vercel.json le envía /api/preview/*
api/_preview/          API (Express), reglas de negocio, datos de ejemplo y migraciones de Postgres
```

En local, `npm run dev` levanta todo junto: el landing en `/` y Preview Koda en `/preview/`, con la API montada en el mismo servidor (`astro.config.mjs`). `npm run preview` (Astro) sirve solo la página, sin la API. Necesita `DATABASE_URL` en `.env.local` (ignorado por git).

## Base de datos

Postgres en Neon. Las migraciones están en `api/_preview/migrations/` y se aplican solas la primera vez que cada instancia de la función recibe una petición (un candado evita que dos instancias las corran a la vez). En ese mismo paso se crean las dos empresas de ejemplo si faltan. Para agregar una tabla, crea `006_lo_que_sea.js` y súmala a la lista de `db.js`.

Para aplicarlas a mano (migraciones y empresas de ejemplo):

```
npm run preview:db
```

Ojo: si tu `.env.local` apunta a la misma base que producción, lo que hagas en local se ve en `kodatech.dev/preview/`.

## Variables de entorno

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | **Obligatoria.** Conexión a Postgres (Neon, con `-pooler` en el host). |
| `PREVIEW_PASSWORD` | Si existe, la API pide usuario y contraseña (el navegador la pide una vez). |
| `PREVIEW_USER` | Usuario para esa contraseña. Por defecto `koda`. |
| `PREVIEW_RATE_API_URL` | Fuente de la tasa del día. Por defecto la tasa oficial del BCV de ve.dolarapi.com. |
