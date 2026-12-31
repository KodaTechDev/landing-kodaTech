/**
 * Colecciones de contenido con validación de frontmatter (zod).
 * Si un archivo no cumple el esquema, `astro build` falla y dice qué campo falta o está mal.
 *
 *   src/content/blog/          → /blog/[slug]/
 *   src/content/servicios/     → /servicios/[slug]/ y /servicios/[slug]/[subslug]/ (carpeta con el slug del padre)
 *   src/content/industrias/    → /industrias/[slug]/
 *   src/content/herramientas/  → /herramientas/[slug]/
 *   src/content/paginas/       → /[slug]/ (p. ej. /empresa-de-desarrollo-de-software-venezuela/)
 *   src/content/autores/       → /autores/[slug]/
 *
 * El slug es el nombre del archivo (sin .md). Guía de campos: docs/contenido.md
 */
import { defineCollection, reference, type SchemaContext } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const faq = z.object({
  question: z.string().min(1, "La pregunta no puede estar vacía"),
  answer: z.string().min(1, "La respuesta no puede estar vacía"),
});

/** Imagen local optimizada por Astro. El texto alternativo es obligatorio. */
const imageWithAlt = ({ image }: SchemaContext) =>
  z.object({
    src: image(),
    alt: z.string().min(1, "El texto alternativo (alt) de la imagen es obligatorio"),
  });

/** Campos comunes a todas las páginas de contenido. */
const common = (ctx: SchemaContext) => ({
  /** Título visible (H1). */
  title: z.string().min(1),
  /** <title> SEO. Si no se indica: "title | KodaTech". */
  seoTitle: z.string().min(1).optional(),
  /** Meta description (≤ 155 caracteres; lo revisa npm run seo-check). */
  description: z.string().min(1),
  /** Palabra clave principal. */
  keyword: z.string().min(1),
  /** Palabras clave secundarias. */
  keywords: z.array(z.string()).default([]),
  /** Fecha de publicación (AAAA-MM-DD). */
  pubDate: z.coerce.date(),
  /** Fecha de la última actualización (AAAA-MM-DD). */
  updatedDate: z.coerce.date().optional(),
  author: reference("autores").optional(),
  image: imageWithAlt(ctx).optional(),
  faqs: z.array(faq).default([]),
  /** true = borrador: no se publica en producción ni entra al sitemap ni al RSS. */
  draft: z.boolean().default(false),
  /** true = noindex (y fuera del sitemap). */
  noindex: z.boolean().default(false),
});

const blog = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/blog" }),
  schema: (ctx) =>
    z.object({
      ...common(ctx),
      // En el blog, autor e imagen son obligatorios (los exige el schema BlogPosting).
      author: reference("autores"),
      image: imageWithAlt(ctx),
      /** Categoría (se usa para los artículos relacionados). */
      category: z.string().min(1),
    }),
});

const serviceLike = (ctx: SchemaContext) =>
  z.object({
    ...common(ctx),
    /** Nombre del servicio para el schema Service (por defecto, title). */
    serviceType: z.string().optional(),
    /** Orden en los listados (menor = primero). */
    order: z.number().default(100),
  });

const servicios = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/servicios" }),
  schema: serviceLike,
});

const industrias = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/industrias" }),
  schema: serviceLike,
});

const herramientas = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/herramientas" }),
  schema: (ctx) => z.object({ ...common(ctx), order: z.number().default(100) }),
});

const paginas = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/paginas" }),
  schema: (ctx) =>
    z.object({
      ...common(ctx),
      /**
       * "venezuela" añade el schema ProfessionalService con areaServed.
       * "legal" quita los bloques comerciales y muestra la fecha y el botón de cookies.
       */
      type: z.enum(["page", "venezuela", "legal"]).default("page"),
    }),
});

const autores = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/autores" }),
  schema: ({ image }) =>
    z.object({
      name: z.string().min(1),
      /** Cargo. */
      role: z.string().min(1),
      photo: image(),
      photoAlt: z.string().min(1, "El texto alternativo (alt) de la foto es obligatorio"),
      /** URL completa del perfil de LinkedIn. Vacío = no se muestra. */
      linkedin: z.union([z.string().url(), z.literal("")]).default(""),
      /** Otros perfiles (sameAs). */
      sameAs: z.array(z.string().url()).default([]),
      /** Resumen corto para la caja de autor de los artículos. */
      shortBio: z.string().min(1),
      seoTitle: z.string().optional(),
      description: z.string().min(1),
    }),
});

export const collections = { blog, servicios, industrias, herramientas, paginas, autores };
