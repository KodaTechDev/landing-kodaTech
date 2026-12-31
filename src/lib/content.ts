/**
 * Utilidades de contenido: borradores, URLs, artículos relacionados y fechas.
 */
import { getCollection, type CollectionEntry } from "astro:content";
import { SITE } from "@/data/site";

/**
 * Los borradores (draft: true) solo se generan en desarrollo (npm run dev) y en los
 * deploys de preview de Vercel, siempre con noindex y un aviso visible.
 * En producción no se generan: no existen, no entran al sitemap ni al RSS.
 */
export const SHOW_DRAFTS =
  import.meta.env.DEV || process.env.VERCEL_ENV === "preview" || process.env.SHOW_DRAFTS === "true";

type Listable = "blog" | "servicios" | "industrias" | "herramientas" | "paginas";

const isVisible = (entry: { data: { draft: boolean } }) => SHOW_DRAFTS || !entry.data.draft;

/** Entradas que se generan en este build (sin borradores en producción). */
export async function getVisible<C extends Listable>(collection: C): Promise<CollectionEntry<C>[]> {
  return (await getCollection(collection, isVisible)) as CollectionEntry<C>[];
}

/** Entradas publicadas de verdad (nunca borradores): para listados públicos, RSS y relacionados. */
export async function getPublished<C extends Listable>(collection: C): Promise<CollectionEntry<C>[]> {
  return (await getCollection(collection, (e: { data: { draft: boolean } }) => !e.data.draft)) as CollectionEntry<C>[];
}

/** Artículos del blog, del más reciente al más antiguo. */
export async function getPosts({ includeDrafts = false } = {}) {
  const posts = includeDrafts ? await getVisible("blog") : await getPublished("blog");
  return posts.sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf());
}

export const urls = {
  post: (id: string) => `/blog/${id}/`,
  service: (id: string) => `/servicios/${id}/`,
  industry: (id: string) => `/industrias/${id}/`,
  tool: (id: string) => `/herramientas/${id}/`,
  page: (id: string) => `/${id}/`,
  author: (id: string) => `/autores/${id}/`,
};

/** <title> SEO: seoTitle si existe; si no, "title | KodaTech". */
export const seoTitle = (data: { title: string; seoTitle?: string }) =>
  data.seoTitle ?? `${data.title} ${SITE.titleSeparator} ${SITE.name}`;

const dateFormat = new Intl.DateTimeFormat("es", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});
export const formatDate = (d: Date) => dateFormat.format(d);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

/** Minutos de lectura (≈ 200 palabras por minuto). */
export const readingTime = (body = "") => Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 200));

const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();

/** Términos de un contenido para comparar relaciones: keyword, keywords y categoría. */
const terms = (data: { keyword: string; keywords: string[]; category?: string }) =>
  new Set([data.keyword, ...data.keywords, ...(data.category ? [data.category] : [])].map(norm));

/** Palabras sueltas de los términos (≥ 4 letras), para coincidencias parciales. */
const words = (set: Set<string>) =>
  new Set([...set].flatMap((t) => t.split(/[^a-z0-9ñ]+/)).filter((w) => w.length >= 4));

/**
 * Artículos relacionados: puntúa por misma categoría, keywords en común y palabras en común.
 * Si no hay suficientes relacionados, completa con los más recientes.
 */
export function relatedPosts(
  posts: CollectionEntry<"blog">[],
  to: { keyword: string; keywords: string[]; category?: string },
  { exclude, limit = 3, fill = true }: { exclude?: string; limit?: number; fill?: boolean } = {},
) {
  const target = terms(to);
  const targetWords = words(target);
  const candidates = posts.filter((p) => p.id !== exclude);

  const scored = candidates
    .map((p) => {
      const t = terms(p.data);
      let score = 0;
      if (to.category && norm(p.data.category) === norm(to.category)) score += 5;
      for (const term of t) if (target.has(term)) score += 3;
      for (const w of words(t)) if (targetWords.has(w)) score += 1;
      return { p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.p.data.pubDate.valueOf() - a.p.data.pubDate.valueOf())
    .map((s) => s.p);

  const result = scored.slice(0, limit);
  if (fill && result.length < limit) {
    for (const p of candidates) {
      if (result.length >= limit) break;
      if (!result.includes(p)) result.push(p);
    }
  }
  return result;
}
