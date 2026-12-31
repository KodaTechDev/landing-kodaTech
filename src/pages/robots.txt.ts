import type { APIRoute } from "astro";

/**
 * robots.txt generado en el build.
 * Permite de forma explícita a los buscadores y a los rastreadores de IA,
 * para que KodaTech pueda aparecer citado en respuestas de buscadores con IA.
 * /api/ (el endpoint del formulario) no se rastrea.
 */
const ALLOWED_BOTS = [
  // Buscadores
  "Googlebot",
  "Bingbot",
  // Rastreadores de IA
  "GPTBot", // OpenAI (entrenamiento)
  "OAI-SearchBot", // ChatGPT Search
  "ClaudeBot", // Anthropic
  "PerplexityBot", // Perplexity
  "Google-Extended", // Gemini / IA de Google
  // Vistas previas de enlaces en redes (ya estaban permitidos en el robots.txt anterior)
  "Twitterbot",
  "facebookexternalhit",
];

export const GET: APIRoute = ({ site }) => {
  const sitemapUrl = new URL("/sitemap-index.xml", site).href;
  const groups = [...ALLOWED_BOTS, "*"].map((bot) => `User-agent: ${bot}\nAllow: /\nDisallow: /api/`);

  const body = `${groups.join("\n\n")}\n\nSitemap: ${sitemapUrl}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
