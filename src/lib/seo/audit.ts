/**
 * Reglas de `npm run seo-check` (lo que revisaba Rank Math). Trabajan sobre el HTML ya generado,
 * que es lo que ven los buscadores. Las usa scripts/seo-check.ts. Guía: docs/seo.md
 */
import { parse, type DefaultTreeAdapterMap } from "parse5";

type Node = DefaultTreeAdapterMap["node"];
type Element = DefaultTreeAdapterMap["element"];

export const LIMITS = { title: 60, description: 155, internalLinks: 3 };

export type PageKind = "article" | "service" | "industry" | "tool" | "page" | "other";

export type PageInfo = {
  /** Ruta de la página, p. ej. "/blog/mi-articulo/". */
  path: string;
  /** "other" = páginas sin archivo en src/content/ (home, proyectos, índices, 404). */
  kind: PageKind;
  keyword?: string;
  /** true = la página debería tener preguntas frecuentes. */
  expectsFaq?: boolean;
};

export type Site = {
  /** Dominios propios: un enlace absoluto a ellos cuenta como interno. */
  hosts: string[];
  /** HTML de cada página generada, por ruta. */
  pages: Map<string, ParsedPage>;
  /** ¿Existe este archivo en el build? (p. ej. "/blog/rss.xml") */
  hasFile: (path: string) => boolean;
};

export type ParsedPage = { root: Node; ids: Set<string> };

// ---------- Recorrido del HTML ----------
const isElement = (n: Node): n is Element => "tagName" in n;
const attr = (el: Element, name: string) => el.attrs.find((a) => a.name === name)?.value;
const hasClass = (el: Element, name: string) => (attr(el, "class") ?? "").split(/\s+/).includes(name);

/** Todos los elementos en orden. `skip` corta una rama completa. */
function* walk(node: Node, skip?: (el: Element) => boolean): Generator<Element> {
  if (!("childNodes" in node)) return;
  for (const child of node.childNodes) {
    if (!isElement(child) || skip?.(child)) continue;
    yield child;
    yield* walk(child, skip);
  }
}
const find = (root: Node, test: (el: Element) => boolean) => {
  for (const el of walk(root)) if (test(el)) return el;
  return undefined;
};

const HIDDEN = new Set(["script", "style", "svg", "template", "noscript"]);
const text = (node: Node, skip?: (el: Element) => boolean): string => {
  if (node.nodeName === "#text") return (node as DefaultTreeAdapterMap["textNode"]).value;
  if (isElement(node) && (HIDDEN.has(node.tagName) || skip?.(node))) return " ";
  if (!("childNodes" in node)) return "";
  // Los bloques se separan con un espacio para no pegar palabras de dos párrafos.
  const inner = node.childNodes.map((c) => text(c, skip)).join("");
  return isElement(node) && /^(p|div|li|h[1-6]|section|br|td|th|dt|dd)$/.test(node.tagName) ? ` ${inner} ` : inner;
};
const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const length = (s: string) => [...s].length;

export function parsePage(html: string): ParsedPage {
  const root = parse(html);
  const ids = new Set<string>();
  for (const el of walk(root)) {
    const id = attr(el, "id");
    if (id) ids.add(id);
  }
  return { root, ids };
}

// ---------- Palabra clave ----------
const ARTICLES = new Set(["el", "la", "los", "las", "un", "una", "unos", "unas"]);
/** Sin tildes, mayúsculas, signos ni artículos: "Automatizar los pedidos" coincide con "automatizar pedidos". */
export const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w && !ARTICLES.has(w))
    .join(" ");
export const hasKeyword = (content: string, keyword: string) => ` ${normalize(content)} `.includes(` ${normalize(keyword)} `);

/**
 * Primera sección del contenido. En las páginas de src/content/, la introducción (hasta el primer H2) o,
 * si el texto empieza por un H2, esa sección completa. La entradilla bajo el H1 no cuenta: es la meta description.
 * En el resto, la <section> que contiene el H1, sin el propio H1.
 */
function firstSection(root: Node): string {
  const prose = find(root, (el) => hasClass(el, "prose"));
  if (prose) {
    let out = "";
    for (const child of prose.childNodes) {
      if (isElement(child) && child.tagName === "h2" && clean(out)) break;
      out += ` ${text(child)} `;
    }
    return clean(out);
  }
  let section: Element | undefined;
  for (const el of walk(root)) {
    if (el.tagName === "section" && find(el, (e) => e.tagName === "h1")) section = el;
  }
  return section ? clean(text(section, (el) => el.tagName === "h1")) : "";
}

// ---------- Enlaces ----------
type Link = { path: string; hash: string; href: string };

function internalLinks(root: Node, page: string, hosts: string[], skip?: (el: Element) => boolean): Link[] {
  const links: Link[] = [];
  for (const el of walk(root, skip)) {
    const href = el.tagName === "a" ? attr(el, "href") : undefined;
    if (href === undefined) continue;
    let url: URL;
    try {
      url = new URL(href, `https://${hosts[0]}${page}`);
    } catch {
      links.push({ path: "", hash: "", href });
      continue;
    }
    if (!/^https?:$/.test(url.protocol) || !hosts.includes(url.host)) continue;
    links.push({ path: decodeURI(url.pathname), hash: decodeURIComponent(url.hash.slice(1)), href });
  }
  return links;
}

function brokenReason(link: Link, site: Site): string | undefined {
  if (!link.path) return "la dirección no es válida";
  if (link.path.startsWith("/api/")) return undefined;
  const target = site.pages.get(link.path);
  if (target) return link.hash && !target.ids.has(link.hash) ? `no existe la sección #${link.hash} en ${link.path}` : undefined;
  if (!link.path.endsWith("/")) {
    if (site.hasFile(link.path)) return undefined;
    if (site.pages.has(`${link.path}/`)) return `falta la barra final: usa ${link.path}/`;
  }
  return "la página no existe";
}

// ---------- Revisión ----------
/** Devuelve los problemas de una página, listos para mostrar. Vacío = todo bien. */
export function auditPage(info: PageInfo, site: Site): string[] {
  const page = site.pages.get(info.path);
  if (!page) return ["La página no se generó en el build."];
  const { root } = page;
  const issues: string[] = [];
  const isContent = info.kind !== "other";

  const titleEl = find(root, (el) => el.tagName === "title" && (el.parentNode as Element | null)?.tagName === "head");
  const title = titleEl ? clean(text(titleEl)) : "";
  if (!title) issues.push("Título (title) vacío.");
  else if (length(title) > LIMITS.title) issues.push(`Título de ${length(title)} caracteres (máximo ${LIMITS.title}): "${title}"`);

  const meta = find(root, (el) => el.tagName === "meta" && attr(el, "name") === "description");
  const description = clean((meta && attr(meta, "content")) ?? "");
  if (!description) issues.push("Meta description vacía.");
  else if (length(description) > LIMITS.description)
    issues.push(`Meta description de ${length(description)} caracteres (máximo ${LIMITS.description}).`);

  const h1 = [...walk(root)].filter((el) => el.tagName === "h1");
  if (h1.length === 0) issues.push("No tiene H1.");
  if (h1.length > 1) issues.push(`Tiene ${h1.length} H1: ${h1.map((el) => `"${clean(text(el))}"`).join(", ")}`);

  // alt="" es correcto en imágenes decorativas, pero en el texto escrito a mano es un olvido.
  const prose = find(root, (el) => hasClass(el, "prose"));
  const inProse = new Set(prose ? walk(prose) : []);
  for (const img of walk(root)) {
    if (img.tagName !== "img") continue;
    const alt = attr(img, "alt");
    if (alt === undefined || (inProse.has(img) && !alt.trim())) issues.push(`Imagen sin texto alternativo (alt): ${attr(img, "src") ?? "sin src"}`);
  }

  // En el contenido solo cuentan los enlaces propios de la página: el menú, el pie, las migas
  // y los botones de contacto están en todas y harían que la regla se cumpliera siempre.
  const main = isContent ? find(root, (el) => el.tagName === "main") : undefined;
  const isCommon = (el: Element) => attr(el, "aria-label") === "Migas de pan" || attr(el, "data-cta") !== undefined;
  const counted = main ? internalLinks(main, info.path, site.hosts, isCommon) : internalLinks(root, info.path, site.hosts);
  const targets = new Set(counted.map((l) => l.path).filter((p) => p && p !== info.path));
  if (targets.size < LIMITS.internalLinks)
    issues.push(
      `Enlaza a ${targets.size} ${targets.size === 1 ? "página interna" : "páginas internas"} (mínimo ${LIMITS.internalLinks})` +
        (main ? ", sin contar menú, migas, botones de contacto ni pie." : "."),
    );

  const broken = new Map<string, string>();
  for (const link of internalLinks(root, info.path, site.hosts)) {
    const reason = brokenReason(link, site);
    if (reason) broken.set(link.href, reason);
  }
  for (const [href, reason] of broken) issues.push(`Enlace roto "${href}": ${reason}.`);

  if (info.expectsFaq) {
    const hasSchema = [...walk(root)].some(
      (el) => el.tagName === "script" && attr(el, "type") === "application/ld+json" && el.childNodes.some((c) => /"FAQPage"/.test("value" in c ? c.value : "")),
    );
    if (!page.ids.has("preguntas-frecuentes") || !hasSchema) issues.push("Faltan preguntas frecuentes (campo faqs).");
  }

  if (info.keyword) {
    // Si falta el título o el H1 ya se avisó arriba: no se repite aquí.
    const missing = [
      title && !hasKeyword(title, info.keyword) && "el título (title)",
      h1.length > 0 && !h1.some((el) => hasKeyword(text(el), info.keyword!)) && "el H1",
      !hasKeyword(firstSection(root), info.keyword) && "la primera sección",
    ].filter(Boolean);
    if (missing.length) issues.push(`La palabra clave "${info.keyword}" no aparece en ${missing.join(", ").replace(/, ([^,]*)$/, " ni en $1")}.`);
  }

  return issues;
}
