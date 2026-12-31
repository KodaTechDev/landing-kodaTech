import { describe, expect, it } from "vitest";
import { buildPageGraph, type PageGraphInput } from "./schema";
import vercel from "../../../vercel.json";

const types = (input: PageGraphInput) =>
  (buildPageGraph(input)["@graph"] as { "@type": string }[]).map((n) => n["@type"]);

const base = { title: "T", description: "D" };
const crumbs = [
  { name: "Inicio", path: "/" },
  { name: "Blog", path: "/blog/" },
];
const author = { name: "Autor", path: "/autores/autor/" };

describe("schema por tipo de página", () => {
  it("todas las páginas llevan Organization, WebSite y WebPage", () => {
    expect(types({ ...base, type: "page", path: "/x/" })).toEqual(["Organization", "WebSite", "WebPage"]);
  });

  it("home y Venezuela llevan ProfessionalService con areaServed", () => {
    for (const type of ["home", "venezuela"] as const) {
      const graph = buildPageGraph({ ...base, type, path: "/" })["@graph"] as Record<string, unknown>[];
      const ps = graph.find((n) => n["@type"] === "ProfessionalService");
      expect(ps?.areaServed).toHaveLength(3);
    }
  });

  it("servicio e industria llevan Service con provider = KodaTech", () => {
    const graph = buildPageGraph({
      ...base,
      type: "service",
      path: "/servicios/x/",
      service: { name: "S", description: "D" },
    })["@graph"] as Record<string, unknown>[];
    expect(graph.find((n) => n["@type"] === "Service")?.provider).toEqual({
      "@id": "https://www.kodatech.dev/#organization",
    });
  });

  it("artículo: BlogPosting, BreadcrumbList y FAQPage", () => {
    const t = types({
      ...base,
      type: "article",
      path: "/blog/x/",
      breadcrumbs: crumbs,
      faqs: [{ question: "¿P?", answer: "R" }],
      article: {
        headline: "H",
        description: "D",
        datePublished: new Date("2026-01-01"),
        author,
        image: { src: "/img.png", width: 10, height: 10 },
      },
    });
    expect(t).toEqual(expect.arrayContaining(["BlogPosting", "BreadcrumbList", "FAQPage"]));
  });

  it("autor: ProfilePage + Person", () => {
    expect(types({ ...base, type: "author", path: author.path, person: author })).toEqual(
      expect.arrayContaining(["ProfilePage", "Person"]),
    );
  });

  it("nunca publica reseñas ni estrellas", () => {
    const json = JSON.stringify(buildPageGraph({ ...base, type: "home", path: "/" }));
    expect(json).not.toMatch(/Review|AggregateRating|ratingValue/);
  });
});

describe("redirecciones (vercel.json)", () => {
  it("son 301 y apuntan a URLs con barra final", () => {
    for (const r of vercel.redirects) {
      expect(r.statusCode).toBe(301);
      expect(r.destination).toMatch(/\/$/);
    }
  });

  it("la regla genérica de barra final es la última", () => {
    expect(vercel.redirects.at(-1)?.destination).toBe("/:path/");
  });

  it("la API de Preview Koda se resuelve antes que la regla general de /api", () => {
    expect(vercel.rewrites.map((r) => r.source)).toEqual(["/api/preview/(.*)", "/api/(.*)"]);
  });
});
