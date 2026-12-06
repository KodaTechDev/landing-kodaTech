// @ts-check
import { defineConfig } from "astro/config";
import react from "@astrojs/react";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // Dominio canónico (con www): es el que usa hoy el og:url del sitio.
  site: "https://www.kodatech.dev",
  // Todas las URLs terminan en "/" (también lo fuerza Vercel con "trailingSlash": true en vercel.json).
  trailingSlash: "always",
  output: "static",
  build: {
    // /proyectos/ → dist/proyectos/index.html
    format: "directory",
  },
  integrations: [react()],
  server: {
    port: 8080,
  },
});
