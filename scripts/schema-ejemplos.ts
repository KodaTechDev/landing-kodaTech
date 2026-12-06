/**
 * Genera el schema JSON-LD de una página de cada tipo con datos de ejemplo, usando el mismo
 * código que el sitio (src/lib/seo/schema.ts). Sirve para probarlos en el validador de Google
 * (https://search.google.com/test/rich-results → pestaña "Código") antes de que existan esas páginas.
 *
 *   npm run schema:ejemplos                 # imprime todos
 *   npm run schema:ejemplos -- <carpeta>    # además guarda un .html por tipo en esa carpeta
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildPageGraph, type PageGraphInput, type PersonData } from "../src/lib/seo/schema.ts";
import { SITE } from "../src/data/site.ts";

const autor: PersonData = {
  name: "Asdrúbal Asencio",
  path: "/autores/asdrubal-asencio/",
  jobTitle: "CEO y cofundador de KodaTech",
  description: "Ingeniero en informática. Dirige proyectos de software a medida y automatización.",
  image: { src: "/images/equipo/asdrubal-asencio.webp", width: 400, height: 400, alt: "Asdrúbal Asencio" },
  sameAs: ["https://www.linkedin.com/in/EJEMPLO/"],
};

const faqs = [
  {
    question: "¿Cuánto tarda un proyecto de automatización de WhatsApp?",
    answer: "Entre 4 y 8 semanas, según las integraciones con inventario y pagos.",
  },
  {
    question: "¿El código es nuestro?",
    answer: "Sí. Al terminar el proyecto el código y la infraestructura son 100 % del cliente.",
  },
];

const ejemplos: Record<string, PageGraphInput> = {
  home: {
    type: "home",
    path: "/",
    title: "Desarrollo de software a medida y automatización | KodaTech",
    description: SITE.description,
    image: SITE.defaultImage,
    dateModified: new Date("2026-11-25"),
  },
  venezuela: {
    type: "venezuela",
    path: "/empresa-de-desarrollo-de-software-venezuela/",
    title: "Empresa de desarrollo de software en Venezuela | KodaTech",
    description: "Desarrollamos software a medida en Venezuela para empresas que quieren automatizar su operación.",
    image: SITE.defaultImage,
    breadcrumbs: [
      { name: "Inicio", path: "/" },
      { name: "Desarrollo de software en Venezuela", path: "/empresa-de-desarrollo-de-software-venezuela/" },
    ],
    faqs,
  },
  servicio: {
    type: "service",
    path: "/servicios/automatizacion-whatsapp/",
    title: "Automatización de WhatsApp para empresas | KodaTech",
    description: "Respuestas, catálogo y pedidos automáticos por WhatsApp, conectados a tu inventario y tus pagos.",
    image: SITE.defaultImage,
    breadcrumbs: [
      { name: "Inicio", path: "/" },
      { name: "Servicios", path: "/servicios/" },
      { name: "Automatización de WhatsApp", path: "/servicios/automatizacion-whatsapp/" },
    ],
    service: {
      name: "Automatización de WhatsApp",
      description: "Respuestas, catálogo y pedidos automáticos por WhatsApp, conectados a tu inventario y tus pagos.",
    },
    faqs,
  },
  industria: {
    type: "industry",
    path: "/industrias/retail/",
    title: "Software a medida para retail | KodaTech",
    description: "Sistemas de inventario, pedidos y ventas por WhatsApp para comercios y cadenas de retail.",
    image: SITE.defaultImage,
    breadcrumbs: [
      { name: "Inicio", path: "/" },
      { name: "Industrias", path: "/industrias/" },
      { name: "Retail", path: "/industrias/retail/" },
    ],
    service: {
      name: "Desarrollo de software para retail",
      description: "Sistemas de inventario, pedidos y ventas por WhatsApp para comercios y cadenas de retail.",
    },
    faqs,
  },
  articulo: {
    type: "article",
    path: "/blog/como-automatizar-pedidos-whatsapp/",
    title: "Cómo automatizar pedidos por WhatsApp | KodaTech",
    description: "Guía paso a paso para dejar de tomar pedidos a mano en WhatsApp.",
    image: { src: SITE.defaultImage.src, width: 1200, height: 630, alt: "Pedidos automáticos por WhatsApp" },
    breadcrumbs: [
      { name: "Inicio", path: "/" },
      { name: "Blog", path: "/blog/" },
      { name: "Cómo automatizar pedidos por WhatsApp", path: "/blog/como-automatizar-pedidos-whatsapp/" },
    ],
    article: {
      headline: "Cómo automatizar pedidos por WhatsApp",
      description: "Guía paso a paso para dejar de tomar pedidos a mano en WhatsApp.",
      datePublished: new Date("2026-12-01"),
      dateModified: new Date("2026-12-05"),
      author: autor,
      image: { src: SITE.defaultImage.src, width: 1200, height: 630, alt: "Pedidos automáticos por WhatsApp" },
      keywords: ["automatizar pedidos whatsapp", "whatsapp business api"],
      section: "Automatización",
    },
    faqs,
  },
  autor: {
    type: "author",
    path: autor.path,
    title: "Asdrúbal Asencio, CEO de KodaTech | KodaTech",
    description: "Artículos y perfil de Asdrúbal Asencio, CEO y cofundador de KodaTech.",
    image: autor.image,
    breadcrumbs: [
      { name: "Inicio", path: "/" },
      { name: "Autores", path: "/autores/" },
      { name: "Asdrúbal Asencio", path: autor.path },
    ],
    person: autor,
  },
};

const outDir = process.argv[2];
if (outDir) mkdirSync(outDir, { recursive: true });

for (const [nombre, input] of Object.entries(ejemplos)) {
  const json = JSON.stringify(buildPageGraph(input), null, 2);
  console.log(`\n===== ${nombre} (${input.path}) =====\n${json}`);
  if (outDir) {
    // HTML mínimo: se puede pegar tal cual en la pestaña "Código" del validador.
    writeFileSync(join(outDir, `${nombre}.html`), `<script type="application/ld+json">\n${json}\n</script>\n`);
  }
}
