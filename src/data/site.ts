/**
 * Datos globales del sitio para SEO y schema (equivale a "Títulos y Metas" + "Local SEO" de Rank Math).
 * Edita aquí y se actualiza en todas las páginas.
 */
import { WHATSAPP_NUMBER } from "./contact.ts";

export const SITE = {
  /** Dominio canónico (debe coincidir con `site` en astro.config.mjs). */
  url: "https://www.kodatech.dev",
  name: "KodaTech",
  legalName: "KodaTech",
  /** Separador de títulos: "Título | KodaTech". */
  titleSeparator: "|",
  locale: "es_VE",
  language: "es",
  description:
    "Automatizamos WhatsApp, procesos e inventario, y creamos agentes de IA, tiendas online y apps a medida para empresas de Latinoamérica y España.",
  email: "contacto@kodatech.dev",
  telephone: `+${WHATSAPP_NUMBER}`,
  /** Logo cuadrado (mínimo 112×112) para el schema Organization. */
  logo: { src: "/favicon.png", width: 192, height: 192 },
  /** Imagen por defecto de Open Graph / Twitter (1200×630). */
  defaultImage: {
    src: "/og/kodatech-og-default.png",
    width: 1200,
    height: 630,
    alt: "KodaTech: desarrollo de software a medida y automatización",
  },
  twitterHandle: "@KodaTech",
  address: {
    addressLocality: "Caracas",
    addressCountry: "VE",
  },
  /**
   * Perfiles oficiales (sameAs). Deja la cadena vacía si aún no existe: no se publica.
   * TODO: completar con las URLs reales.
   */
  social: {
    linkedin: "",
    instagram: "",
  },
  /** Zonas que atiende la empresa (areaServed de ProfessionalService). */
  areaServed: [
    { "@type": "Country", name: "Venezuela" },
    { "@type": "Place", name: "Latinoamérica" },
    { "@type": "Country", name: "España" },
  ],
} as const;

/** URL absoluta a partir de una ruta ("/proyectos/" → "https://www.kodatech.dev/proyectos/"). */
export const absoluteUrl = (path: string) => new URL(path, SITE.url).href;

/** Perfiles sociales no vacíos. */
export const sameAs = (): string[] => Object.values(SITE.social).filter(Boolean);
