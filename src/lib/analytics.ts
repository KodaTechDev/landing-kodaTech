/**
 * Configuración de Google Analytics 4 (se resuelve en el build). Guía: docs/analitica.md
 *
 * El ID va en la variable de entorno PUBLIC_GA_ID (p. ej. G-XXXXXXXXXX). Sin ID no se genera
 * ni el script de medición ni el aviso de cookies.
 *
 * En los previews de Vercel nunca se mide, aunque la variable esté definida: solo se muestra
 * el aviso de cookies para poder revisarlo.
 */
const rawId = (import.meta.env.PUBLIC_GA_ID ?? "").trim();

if (rawId && !/^G-[A-Z0-9]+$/.test(rawId)) {
  throw new Error(`PUBLIC_GA_ID no es un ID de medición de GA4 válido: "${rawId}". Debe tener el formato G-XXXXXXXXXX.`);
}

const isPreview = process.env.VERCEL_ENV === "preview";

/** ID de medición, o "" si no se debe medir. */
export const GA_ID: string = isPreview ? "" : rawId;

/** true = la página lleva el aviso de cookies y el enlace "Cookies" del pie. */
export const SHOW_COOKIE_CONSENT = Boolean(GA_ID) || isPreview;
