// Función de Vercel para Preview Koda. vercel.json envía /api/preview/<ruta> aquí con ?path=<ruta>;
// se reconstruye la URL original para que el router de Express la entienda.
import { createPreviewApp } from './_preview/app.js';

export default function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const rest = url.searchParams.get('path');
  if (rest !== null) {
    url.searchParams.delete('path');
    req.url = `/api/preview/${rest}${url.search}`;
  }
  return createPreviewApp()(req, res);
}
