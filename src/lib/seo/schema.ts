/**
 * Schema JSON-LD automático según el tipo de página (equivale al módulo Schema de Rank Math).
 *
 * Todas las páginas publican un único <script type="application/ld+json"> con un @graph:
 *   - Organization y WebSite (en todo el sitio)
 *   - WebPage (o ProfilePage / CollectionPage) de la página actual
 *   - BreadcrumbList (páginas internas)
 *   - ProfessionalService (home y página de Venezuela)
 *   - Service (páginas de servicio e industria), BlogPosting (artículos), Person (autores)
 *   - FAQPage (si la página tiene FAQs)
 *
 * Importante: no se generan reseñas ni estrellas (Review / AggregateRating) sobre la propia empresa.
 *
 * Se importa con extensión .ts para poder usarlo también desde scripts de Node.
 */
import { SITE, absoluteUrl, sameAs } from "../../data/site.ts";

export type PageType =
  | "home"
  | "venezuela"
  | "page"
  | "service"
  | "industry"
  | "article"
  | "blog"
  | "author";

export interface Crumb {
  name: string;
  /** Ruta interna, p. ej. "/blog/". */
  path: string;
}

export interface Faq {
  question: string;
  answer: string;
}

export interface SchemaImage {
  src: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface PersonData {
  name: string;
  /** Ruta de su página de autor, p. ej. "/autores/asdrubal-asencio/". */
  path: string;
  jobTitle?: string;
  image?: SchemaImage;
  description?: string;
  sameAs?: string[];
}

export interface ServiceData {
  name: string;
  description: string;
  /** Tipo de servicio (p. ej. "Automatización de WhatsApp"). Por defecto, name. */
  serviceType?: string;
}

export interface ArticleData {
  headline: string;
  description: string;
  datePublished: Date;
  dateModified?: Date;
  author: PersonData;
  image: SchemaImage;
  keywords?: string[];
  section?: string;
}

export interface PageGraphInput {
  type: PageType;
  /** Ruta de la página, p. ej. "/proyectos/". */
  path: string;
  title: string;
  description: string;
  image?: SchemaImage;
  breadcrumbs?: Crumb[];
  faqs?: Faq[];
  datePublished?: Date;
  dateModified?: Date;
  service?: ServiceData;
  article?: ArticleData;
  person?: PersonData;
}

type Node = Record<string, unknown>;

export const ids = {
  organization: absoluteUrl("/#organization"),
  website: absoluteUrl("/#website"),
  professionalService: absoluteUrl("/#professionalservice"),
  logo: absoluteUrl("/#logo"),
  webpage: (path: string) => `${absoluteUrl(path)}#webpage`,
  breadcrumb: (path: string) => `${absoluteUrl(path)}#breadcrumb`,
  faq: (path: string) => `${absoluteUrl(path)}#faq`,
  service: (path: string) => `${absoluteUrl(path)}#service`,
  article: (path: string) => `${absoluteUrl(path)}#article`,
  person: (path: string) => `${absoluteUrl(path)}#person`,
  image: (path: string) => `${absoluteUrl(path)}#primaryimage`,
};

const iso = (d?: Date) => (d ? d.toISOString() : undefined);

/** Quita claves undefined, null, "" y arrays vacíos para no publicar campos vacíos. */
function clean<T extends Node>(node: T): T {
  return Object.fromEntries(
    Object.entries(node).filter(
      ([, v]) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0),
    ),
  ) as T;
}

export function imageObject(img: SchemaImage, id?: string): Node {
  return clean({
    "@type": "ImageObject",
    "@id": id,
    url: absoluteUrl(img.src),
    contentUrl: absoluteUrl(img.src),
    width: img.width,
    height: img.height,
    caption: img.alt,
  });
}

export function organization(): Node {
  return clean({
    "@type": "Organization",
    "@id": ids.organization,
    name: SITE.name,
    legalName: SITE.legalName,
    url: absoluteUrl("/"),
    logo: imageObject(SITE.logo, ids.logo),
    image: { "@id": ids.logo },
    email: SITE.email,
    telephone: SITE.telephone,
    address: { "@type": "PostalAddress", ...SITE.address },
    sameAs: sameAs(),
  });
}

export function website(): Node {
  return {
    "@type": "WebSite",
    "@id": ids.website,
    url: absoluteUrl("/"),
    name: SITE.name,
    description: SITE.description,
    inLanguage: SITE.language,
    publisher: { "@id": ids.organization },
  };
}

export function professionalService(): Node {
  return clean({
    "@type": "ProfessionalService",
    "@id": ids.professionalService,
    name: SITE.name,
    description: SITE.description,
    url: absoluteUrl("/"),
    image: absoluteUrl(SITE.defaultImage.src),
    logo: { "@id": ids.logo },
    email: SITE.email,
    telephone: SITE.telephone,
    address: { "@type": "PostalAddress", ...SITE.address },
    areaServed: SITE.areaServed,
    parentOrganization: { "@id": ids.organization },
    sameAs: sameAs(),
  });
}

export function breadcrumbList(path: string, crumbs: Crumb[]): Node {
  return {
    "@type": "BreadcrumbList",
    "@id": ids.breadcrumb(path),
    itemListElement: crumbs.map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: absoluteUrl(c.path),
    })),
  };
}

export function faqPage(path: string, faqs: Faq[]): Node {
  return {
    "@type": "FAQPage",
    "@id": ids.faq(path),
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };
}

export function service(path: string, data: ServiceData): Node {
  return {
    "@type": "Service",
    "@id": ids.service(path),
    name: data.name,
    serviceType: data.serviceType ?? data.name,
    description: data.description,
    url: absoluteUrl(path),
    provider: { "@id": ids.organization },
    areaServed: SITE.areaServed,
    mainEntityOfPage: { "@id": ids.webpage(path) },
  };
}

export function person(p: PersonData): Node {
  return clean({
    "@type": "Person",
    "@id": ids.person(p.path),
    name: p.name,
    url: absoluteUrl(p.path),
    jobTitle: p.jobTitle,
    description: p.description,
    image: p.image ? imageObject(p.image) : undefined,
    sameAs: p.sameAs?.filter(Boolean),
    worksFor: { "@id": ids.organization },
  });
}

export function blogPosting(path: string, a: ArticleData): Node {
  return clean({
    "@type": "BlogPosting",
    "@id": ids.article(path),
    headline: a.headline,
    description: a.description,
    datePublished: iso(a.datePublished),
    dateModified: iso(a.dateModified ?? a.datePublished),
    author: {
      "@type": "Person",
      "@id": ids.person(a.author.path),
      name: a.author.name,
      url: absoluteUrl(a.author.path),
    },
    publisher: { "@id": ids.organization },
    image: imageObject(a.image, ids.image(path)),
    keywords: a.keywords?.join(", "),
    articleSection: a.section,
    inLanguage: SITE.language,
    isPartOf: { "@id": ids.webpage(path) },
    mainEntityOfPage: { "@id": ids.webpage(path) },
  });
}

const webPageType: Record<PageType, string> = {
  home: "WebPage",
  venezuela: "WebPage",
  page: "WebPage",
  service: "WebPage",
  industry: "WebPage",
  article: "WebPage",
  blog: "CollectionPage",
  author: "ProfilePage",
};

export function webPage(input: PageGraphInput): Node {
  const { type, path } = input;
  const hasCrumbs = (input.breadcrumbs?.length ?? 0) > 1;
  return clean({
    "@type": webPageType[type],
    "@id": ids.webpage(path),
    url: absoluteUrl(path),
    name: input.title,
    description: input.description,
    inLanguage: SITE.language,
    isPartOf: { "@id": ids.website },
    about: type === "home" || type === "venezuela" ? { "@id": ids.organization } : undefined,
    primaryImageOfPage: input.image ? imageObject(input.image) : undefined,
    datePublished: iso(input.datePublished),
    dateModified: iso(input.dateModified),
    breadcrumb: hasCrumbs ? { "@id": ids.breadcrumb(path) } : undefined,
    mainEntity: type === "author" && input.person ? { "@id": ids.person(input.person.path) } : undefined,
  });
}

/** Construye el @graph completo de una página según su tipo. */
export function buildPageGraph(input: PageGraphInput): Node {
  const { type, path } = input;
  const graph: Node[] = [organization(), website(), webPage(input)];

  if (input.breadcrumbs && input.breadcrumbs.length > 1) graph.push(breadcrumbList(path, input.breadcrumbs));
  if (type === "home" || type === "venezuela") graph.push(professionalService());
  if ((type === "service" || type === "industry") && input.service) graph.push(service(path, input.service));
  if (type === "article" && input.article) graph.push(blogPosting(path, input.article));
  if (type === "author" && input.person) graph.push(person(input.person));
  if (input.faqs && input.faqs.length > 0) graph.push(faqPage(path, input.faqs));

  return { "@context": "https://schema.org", "@graph": graph };
}

/** JSON seguro para incrustar en <script> (evita cerrar la etiqueta con "</"). */
export const toJsonLd = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
