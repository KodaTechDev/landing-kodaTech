import { describe, expect, it } from "vitest";
import { auditPage, hasKeyword, parsePage, type PageInfo, type Site } from "./audit";

const PATH = "/blog/prueba/";
const info: PageInfo = { path: PATH, kind: "article", keyword: "automatizar pedidos por WhatsApp", expectsFaq: true };

const parts = {
  title: "<title>Cómo automatizar pedidos por WhatsApp | KodaTech</title>",
  description: '<meta name="description" content="Una descripción correcta.">',
  schema: '<script type="application/ld+json">{"@graph":[{"@type":"FAQPage"}]}</script>',
  h1: "<h1>Cómo automatizar los pedidos por WhatsApp</h1>",
  body: "<p>Para automatizar pedidos por WhatsApp no hace falta cambiar de canal.</p><h2>Otra</h2><p>Texto.</p>",
  links: '<a href="/">Inicio</a> <a href="/proyectos/">P</a> <a href="https://kodatech.dev/blog/">B</a>',
  image: '<img src="/a.webp" alt="Un teléfono">',
  faq: '<section id="preguntas-frecuentes"></section>',
};

const page = (change: Partial<typeof parts> = {}) => {
  const p = { ...parts, ...change };
  return `<!doctype html><html><head>${p.title}${p.description}${p.schema}</head><body>
    <header><a href="/servicios/">Menú</a></header>
    <main><nav aria-label="Migas de pan"><a href="/servicios/">Migas</a></nav>${p.h1}
    <div class="prose">${p.body}${p.links}</div>${p.image}${p.faq}<a href="/#contact" data-cta="agendar-consulta">CTA</a></main></body></html>`;
};

const audit = (change: Partial<typeof parts> = {}, overrides: Partial<PageInfo> = {}) => {
  const empty = parsePage("<p>x</p>");
  const site: Site = {
    hosts: ["www.kodatech.dev", "kodatech.dev"],
    pages: new Map([
      [PATH, parsePage(page(change))],
      ["/", parsePage('<section id="contact"></section>')],
      ["/proyectos/", empty],
      ["/blog/", empty],
      ["/servicios/", empty],
    ]),
    hasFile: (path) => path === "/blog/rss.xml",
  };
  return auditPage({ ...info, ...overrides }, site);
};

describe("seo-check", () => {
  it("no marca nada en una página correcta", () => {
    expect(audit()).toEqual([]);
  });

  it.each<[string, Partial<typeof parts>, RegExp]>([
    ["título vacío", { title: "<title></title>" }, /^Título \(title\) vacío/],
    ["título largo", { title: `<title>automatizar pedidos por WhatsApp ${"x".repeat(40)}</title>` }, /^Título de \d+ caracteres/],
    ["descripción vacía", { description: "" }, /^Meta description vacía/],
    ["descripción larga", { description: `<meta name="description" content="${"x".repeat(156)}">` }, /^Meta description de 156/],
    ["dos H1", { h1: parts.h1 + "<h1>Otro</h1>" }, /^Tiene 2 H1/],
    ["imagen sin alt", { image: '<img src="/a.webp">' }, /^Imagen sin texto alternativo/],
    ["imagen del texto con alt vacío", { body: `${parts.body}<img src="/b.webp" alt="">` }, /^Imagen sin texto alternativo.*b\.webp/],
    ["pocos enlaces", { links: '<a href="/">Inicio</a> <a href="/#contact">Contacto</a>' }, /^Enlaza a 1 página interna/],
    ["enlace roto", { links: `${parts.links}<a href="/no-existe/">x</a>` }, /^Enlace roto "\/no-existe\/": la página no existe/],
    ["enlace sin barra final", { links: `${parts.links}<a href="/servicios">x</a>` }, /falta la barra final: usa \/servicios\//],
    ["sección inexistente", { links: `${parts.links}<a href="/#nada">x</a>` }, /no existe la sección #nada/],
    ["sin FAQ", { faq: "" }, /^Faltan preguntas frecuentes/],
    ["FAQ sin schema", { schema: "" }, /^Faltan preguntas frecuentes/],
    ["keyword fuera del título", { title: "<title>Otra cosa</title>" }, /no aparece en el título \(title\)\.$/],
    ["keyword fuera del H1", { h1: "<h1>Otra cosa</h1>" }, /no aparece en el H1\.$/],
    ["keyword fuera de la primera sección", { body: "<p>Hola.</p><h2>Automatizar pedidos por WhatsApp</h2>" }, /no aparece en la primera sección\.$/],
  ])("avisa de: %s", (_name, change, expected) => {
    const issues = audit(change);
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(expected);
  });

  it("avisa si no hay H1", () => {
    expect(audit({ h1: "" })).toEqual(["No tiene H1."]);
  });

  it("acepta archivos, correos, enlaces externos y anclas que existen", () => {
    const links = `${parts.links}<a href="/blog/rss.xml">RSS</a><a href="mailto:a@b.c">m</a><a href="https://otro.com/x">e</a><a href="/#contact">c</a>`;
    expect(audit({ links })).toEqual([]);
  });

  it("solo exige FAQ donde el tipo de página la espera", () => {
    expect(audit({ faq: "", schema: "" }, { expectsFaq: false })).toEqual([]);
  });

  it("si el texto empieza por un H2, esa es la primera sección", () => {
    expect(audit({ body: "<h2>Qué es</h2><p>Automatizar pedidos por WhatsApp es…</p><h2>Más</h2>" })).toEqual([]);
  });

  it("compara la keyword sin tildes, mayúsculas ni artículos, pero con palabras completas", () => {
    expect(hasKeyword("AUTOMATIZACIÓN de la cocina", "automatizacion de cocina")).toBe(true);
    expect(hasKeyword("aplicaciones", "aplicación")).toBe(false);
  });
});
