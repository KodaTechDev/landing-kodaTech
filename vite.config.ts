import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { pathToFileURL } from "url";
import { componentTagger } from "lovable-tagger";

/**
 * Preview Koda (/preview) en desarrollo: monta su API en el mismo servidor de Vite.
 * En Vercel la misma API corre como función (api/preview.js).
 */
function previewKodaApi(): Plugin {
  return {
    name: "preview-koda-api",
    apply: "serve",
    async configureServer(server) {
      // La API lee DATABASE_URL de .env.local (en Vercel es una variable de entorno del proyecto).
      process.env.DATABASE_URL ||= loadEnv("development", __dirname, "").DATABASE_URL;
      const url = pathToFileURL(path.resolve(__dirname, "api/_preview/app.js")).href;
      const { createPreviewApp } = await import(/* @vite-ignore */ url);
      const app = createPreviewApp();
      server.middlewares.use((req, res, next) => {
        if (req.url?.startsWith("/api/preview")) return app(req, res);
        if (req.url === "/preview") { res.writeHead(301, { Location: "/preview/" }); return res.end(); }
        next();
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    hmr: {
      overlay: false,
    },
  },
  plugins: [react(), previewKodaApi(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      // Dos páginas: el landing (/) y Preview Koda (/preview/), cada una con sus propios estilos.
      input: {
        main: path.resolve(__dirname, "index.html"),
        preview: path.resolve(__dirname, "preview/index.html"),
      },
    },
  },
}));
