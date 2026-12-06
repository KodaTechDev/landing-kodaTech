import { render, type CollectionEntry } from "astro:content";

type Renderable = CollectionEntry<"blog" | "servicios" | "industrias" | "herramientas" | "paginas">;

/**
 * Renderiza el Markdown de una entrada y exige un solo H1 por página:
 * el H1 es el `title` del frontmatter, así que el cuerpo debe empezar en H2 (##).
 */
export async function renderEntry(entry: Renderable) {
  const rendered = await render(entry);
  const h1 = rendered.headings.filter((h) => h.depth === 1);
  if (h1.length > 0) {
    throw new Error(
      `[contenido] ${entry.collection}/${entry.id}: el cuerpo tiene un H1 ("# ${h1[0].text}"). ` +
        `El H1 de la página es el title del frontmatter; usa "##" para las secciones.`,
    );
  }
  return rendered;
}
