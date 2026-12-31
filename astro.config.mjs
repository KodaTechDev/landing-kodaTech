// @ts-check
import { defineConfig, fontProviders } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { existsSync, readFileSync } from "node:fs";
import { loadEnv } from "vite";

const SITE_URL = "https://www.kodatech.dev";
const OUT_DIR = new URL("./dist/", import.meta.url);

/**
 * Lee el HTML ya generado de una URL del sitio. El sitemap se crea al final del build,
 * así que cada página ya está en dist/ y su <head> es la única fuente de verdad:
 *  - meta robots con "noindex"  → la página no entra al sitemap
 *  - og:updated_time            → <lastmod> (sale de dateModified / la fecha de actualización)
 * Los borradores (draft: true) ni siquiera se generan, así que tampoco aparecen.
 */
function builtHtml(pageUrl) {
  const { pathname } = new URL(pageUrl);
  const file = new URL(`.${pathname}${pathname.endsWith("/") ? "index.html" : ""}`, OUT_DIR);
  return existsSync(file) ? readFileSync(file, "utf8") : "";
}
const isNoindex = (html) => /<meta name="robots" content="[^"]*noindex/i.test(html);
const lastmodOf = (html) => html.match(/<meta property="og:updated_time" content="([^"]+)"/)?.[1];

/**
 * Preview Koda (/preview/) en desarrollo: monta su API en el mismo servidor de `npm run dev`.
 * En Vercel la misma API corre como función (api/preview.js).
 */
function previewKodaApi() {
  return {
    name: "preview-koda-api",
    apply: "serve",
    enforce: "post",
    async configureServer(server) {
      // La API lee DATABASE_URL de .env.local (en Vercel es una variable de entorno del proyecto).
      process.env.DATABASE_URL ||= loadEnv("development", process.cwd(), "").DATABASE_URL ?? "";
      const { createPreviewApp } = await import("./api/_preview/app.js");
      const app = createPreviewApp();
      // Va la primera de la cola y se añade después de las de Astro: si no, trailingSlash: "always"
      // respondería 404 a las rutas de la API, que no llevan barra final.
      return () => {
        server.middlewares.stack.unshift({
          route: "",
          handle: (req, res, next) => (req.url?.startsWith("/api/preview") ? app(req, res) : next()),
        });
      };
    },
  };
}

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Dominio canónico (con www). kodatech.dev redirige con 308 a este dominio en Vercel.
  site: SITE_URL,
  // Todas las URLs terminan en "/". En Vercel, la última regla de vercel.json → redirects redirige con 301
  // cualquier URL sin barra final a su versión con barra (excepto /api/ y archivos con extensión).
  trailingSlash: "always",
  output: "static",
  build: {
    // /proyectos/ → dist/proyectos/index.html
    format: "directory",
  },
  // Fuentes servidas desde el propio dominio (Astro las descarga de Google en el build):
  // sin @import a fonts.googleapis.com que bloquee el render, font-display: swap,
  // fuentes de respaldo ajustadas a las métricas (menos salto de diseño) y precarga en BaseLayout.
  // Sora y Outfit son variables: un solo archivo woff2 (latin) por familia cubre todos los pesos.
  fonts: [
    {
      provider: fontProviders.google(),
      name: "Sora",
      cssVariable: "--font-sora",
      weights: ["400 800"],
      styles: ["normal"],
      subsets: ["latin"],
      display: "swap",
      fallbacks: ["sans-serif"],
    },
    {
      provider: fontProviders.google(),
      name: "Outfit",
      cssVariable: "--font-outfit",
      weights: ["300 700"],
      styles: ["normal"],
      subsets: ["latin"],
      display: "swap",
      fallbacks: ["sans-serif"],
    },
  ],
  integrations: [
    react(),
    sitemap({
      filter: (page) => !isNoindex(builtHtml(page)),
      serialize: (item) => {
        const lastmod = lastmodOf(builtHtml(item.url));
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
  vite: {
    plugins: [previewKodaApi()],
  },
  server: {
    port: 8080,
  },
});
