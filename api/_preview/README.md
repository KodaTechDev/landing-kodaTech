# Preview Koda (/preview)

Página de prueba donde un negocio crea su sistema de ejemplo y lo recorre: vender, comprar, cobrar y ver reportes. Vive aparte del landing; el único enlace está en el footer ("Prueba tu negocio").

## Dónde está cada cosa

```
preview/index.html     entrada de la página (segunda página del build de Vite)
src/preview/           interfaz: JS sin framework y su propio CSS, aislado del landing
api/preview.js         función de Vercel; vercel.json le envía /api/preview/*
api/_preview/          API (Express), reglas de negocio, datos de ejemplo y migraciones SQLite
```

En local, `npm run dev` levanta todo junto: el landing en `/` y Preview Koda en `/preview/`, con la API montada en el mismo servidor de Vite. La base local queda en `.data/preview-koda.db` (ignorada por git).

## Base de datos

SQLite con migraciones en `api/_preview/migrations/` (se aplican solas al arrancar). Para agregar una tabla, crea `005_lo_que_sea.js` y súmala a la lista de `db.js`.

En Vercel la base vive en `/tmp`: es temporal. Cuando la función arranca en frío se rehace con las dos empresas de ejemplo, y las páginas creadas por visitantes se pierden. Sirve para mostrar, no para guardar. El paso siguiente es una base persistente (por ejemplo Turso, que es SQLite en la nube, o Postgres).

## Variables de entorno (opcionales)

| Variable | Para qué |
| --- | --- |
| `PREVIEW_PASSWORD` | Si existe, la API pide usuario y contraseña (el navegador la pide una vez). |
| `PREVIEW_USER` | Usuario para esa contraseña. Por defecto `koda`. |
| `PREVIEW_DB` | Ruta del archivo SQLite. |
| `PREVIEW_RATE_API_URL` | Fuente de la tasa del día. Por defecto la tasa oficial del BCV de ve.dolarapi.com. |
