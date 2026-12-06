#!/usr/bin/env node
/**
 * IndexNow: avisa a Bing (y a los buscadores que comparten IndexNow: Yandex, Seznam, Naver…)
 * de las páginas publicadas o actualizadas.
 *
 * Se ejecuta solo en GitHub Actions después de cada deploy de producción en Vercel
 * (.github/workflows/indexnow.yml). También se puede lanzar a mano:
 *
 *   npm run indexnow -- --dry-run                 # muestra qué enviaría, sin enviar
 *   npm run indexnow -- --all                     # envía todas las URLs del sitemap
 *   npm run indexnow -- https://www.kodatech.dev/blog/mi-articulo/   # URLs concretas
 *   npm run indexnow -- --state .indexnow/state.json   # solo las nuevas o con lastmod distinto
 *
 * La clave es el archivo public/<clave>.txt (su contenido es la propia clave) y se publica en
 * https://www.kodatech.dev/<clave>.txt, que es como IndexNow verifica que el sitio es nuestro.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const SITE_URL = "https://www.kodatech.dev";
const ENDPOINT = "https://api.indexnow.org/indexnow";
const MAX_URLS = 10_000;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const explicitUrls = args.filter((a, i) => a.startsWith("http") && args[i - 1] !== "--sitemap");
const dryRun = flag("--dry-run");
const statePath = option("--state");
const sitemapUrl = option("--sitemap") ?? `${SITE_URL}/sitemap-index.xml`;

function readKey() {
  const dir = new URL("../public/", import.meta.url);
  for (const file of readdirSync(dir)) {
    const match = file.match(/^([a-f0-9]{32})\.txt$/);
    if (match && readFileSync(new URL(file, dir), "utf8").trim() === match[1]) return match[1];
  }
  throw new Error("No se encontró la clave de IndexNow (public/<clave>.txt).");
}

async function fetchText(url) {
  const res = await fetch(url, { headers: { "User-Agent": "kodatech-indexnow" } });
  if (!res.ok) throw new Error(`${url} respondió ${res.status}`);
  return res.text();
}

/** Devuelve { url: lastmod } de todas las URLs del sitemap (sigue los sitemap-index). */
async function readSitemap(url) {
  const xml = await fetchText(url);
  const entries = {};
  if (xml.includes("<sitemapindex")) {
    for (const [, loc] of xml.matchAll(/<sitemap>\s*<loc>([^<]+)<\/loc>/g)) {
      Object.assign(entries, await readSitemap(loc.trim()));
    }
    return entries;
  }
  for (const [, block] of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    const lastmod = block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? "";
    if (loc) entries[loc] = lastmod;
  }
  return entries;
}

async function submit(key, urls) {
  const host = new URL(SITE_URL).host;
  for (let i = 0; i < urls.length; i += MAX_URLS) {
    const urlList = urls.slice(i, i + MAX_URLS);
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host, key, keyLocation: `${SITE_URL}/${key}.txt`, urlList }),
    });
    // 200 = recibido, 202 = recibido y la clave se está validando.
    if (res.status !== 200 && res.status !== 202) {
      throw new Error(`IndexNow respondió ${res.status}: ${await res.text()}`);
    }
    console.log(`IndexNow: ${urlList.length} URL(s) enviadas (HTTP ${res.status}).`);
  }
}

async function main() {
  const key = readKey();
  let urls;
  let current;

  if (explicitUrls.length) {
    urls = explicitUrls;
  } else {
    current = await readSitemap(sitemapUrl);
    if (flag("--all") || !statePath) {
      urls = Object.keys(current);
    } else {
      const previous = existsSync(statePath) ? JSON.parse(readFileSync(statePath, "utf8")) : {};
      urls = Object.entries(current)
        .filter(([url, lastmod]) => !(url in previous) || previous[url] !== lastmod)
        .map(([url]) => url);
    }
  }

  const foreign = urls.filter((u) => !u.startsWith(`${SITE_URL}/`));
  if (foreign.length) throw new Error(`URLs fuera de ${SITE_URL}: ${foreign.join(", ")}`);

  if (urls.length === 0) {
    console.log("IndexNow: no hay páginas nuevas ni actualizadas.");
  } else {
    console.log(urls.map((u) => `  ${u}`).join("\n"));
    if (dryRun) console.log(`(dry-run) Se enviarían ${urls.length} URL(s).`);
    else await submit(key, urls);
  }

  if (statePath && current && !dryRun) {
    mkdirSync(dirname(statePath), { recursive: true });
    writeFileSync(statePath, JSON.stringify(current, null, 2));
  }
}

main().catch((err) => {
  console.error(`IndexNow: ${err.message}`);
  process.exit(1);
});
