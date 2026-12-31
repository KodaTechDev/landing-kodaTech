/**
 * npm run seo-check — revisión SEO de todas las páginas antes de publicar.
 *
 *   npm run seo-check                          todas las páginas y borradores
 *   npm run seo-check -- /blog/mi-articulo/    solo las rutas indicadas
 *
 * Compila la web dos veces en .seo-check/ (no toca dist/): como en producción, para las páginas publicadas,
 * y con borradores, para revisar lo que aún no se publica. Así un enlace de una página publicada
 * a un borrador se detecta como roto.
 *
 * Termina con código 1 si alguna página publicada tiene problemas. Los de los borradores solo se listan.
 * Las reglas están en src/lib/seo/audit.ts.
 */
import { spawnSync } from "node:child_process";
import { existsSync, globSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { SITE } from "../src/data/site.ts";
import { auditPage, parsePage, type PageInfo, type PageKind, type Site } from "../src/lib/seo/audit.ts";

const ROOT = join(import.meta.dirname, "..");
const WORK = join(ROOT, ".seo-check");

/** Palabra clave de las páginas que no tienen archivo en src/content/. */
const STATIC_KEYWORDS: Record<string, string> = {
  "/": "desarrollo de software a medida",
  "/proyectos/": "proyectos de software a medida",
};

/** Páginas que no se revisan. */
const IGNORED = new Set([
  "/preview/", // Preview Koda: aplicación aparte, con noindex.
]);

const COLLECTIONS: { folder: string; prefix: string; kind: PageKind; expectsFaq: (data: Frontmatter) => boolean }[] = [
  { folder: "blog", prefix: "/blog/", kind: "article", expectsFaq: () => true },
  { folder: "servicios", prefix: "/servicios/", kind: "service", expectsFaq: () => true },
  { folder: "industrias", prefix: "/industrias/", kind: "industry", expectsFaq: () => true },
  { folder: "herramientas", prefix: "/herramientas/", kind: "tool", expectsFaq: () => false },
  { folder: "paginas", prefix: "/", kind: "page", expectsFaq: (data) => data.type === "venezuela" },
];

type Frontmatter = { keyword?: string; draft?: boolean; type?: string };
type Entry = PageInfo & { draft: boolean };

function readEntries(): Map<string, Entry> {
  const entries = new Map<string, Entry>();
  for (const { folder, prefix, kind, expectsFaq } of COLLECTIONS) {
    const base = join(ROOT, "src/content", folder);
    for (const file of globSync("**/*.md", { cwd: base })) {
      const source = readFileSync(join(base, file), "utf8");
      const data: Frontmatter = parseYaml(source.match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "") ?? {};
      const path = `${prefix}${file.replaceAll("\\", "/").replace(/\.md$/, "")}/`;
      // Las páginas legales no necesitan enlaces propios: cuentan los de toda la página, como en la home.
      entries.set(path, { path, kind: data.type === "legal" ? "other" : kind, keyword: data.keyword, expectsFaq: expectsFaq(data), draft: data.draft === true });
    }
  }
  return entries;
}

function build(name: string, showDrafts: boolean): Site {
  const outDir = join(WORK, name);
  rmSync(outDir, { recursive: true, force: true });
  const { status, stdout, stderr } = spawnSync(process.execPath, [join(ROOT, "node_modules/astro/bin/astro.mjs"), "build", "--outDir", outDir], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, SHOW_DRAFTS: String(showDrafts), VERCEL_ENV: "", PUBLIC_GA_ID: "" },
  });
  if (status !== 0) {
    console.error(`${stdout}\n${stderr}\nEl build falló: corrige el error de arriba y vuelve a ejecutar npm run seo-check.`);
    process.exit(2);
  }
  const pages: Site["pages"] = new Map();
  for (const file of globSync("**/*.html", { cwd: outDir })) {
    const path = `/${file.replaceAll("\\", "/").replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "/")}`;
    pages.set(path, parsePage(readFileSync(join(outDir, file), "utf8")));
  }
  const host = new URL(SITE.url).host;
  return {
    hosts: [host, host.replace(/^www\./, "")],
    pages,
    hasFile: (path) => existsSync(join(outDir, path)) && statSync(join(outDir, path)).isFile(),
  };
}

const only = process.argv.slice(2).map((p) => `/${p.replace(/^\/|\/$/g, "")}/`.replace("//", "/"));
const wanted = (path: string) => !IGNORED.has(path) && (only.length === 0 || only.includes(path));

console.log("Compilando la web…");
const entries = readEntries();
const published = build("publicado", false);
const drafts = [...entries.values()].filter((e) => e.draft && wanted(e.path));
const withDrafts = drafts.length ? build("borradores", true) : published;

const missing = only.filter((path) => !published.pages.has(path) && !entries.has(path));
if (missing.length) {
  console.error(`No existe ninguna página con esta ruta: ${missing.join(", ")}`);
  process.exit(2);
}

// Las rutas publicadas salen del build y del contenido: si una entrada no generó página, también se avisa.
const publishedPaths = new Set([...published.pages.keys(), ...[...entries.values()].filter((e) => !e.draft).map((e) => e.path)]);

function report(label: string, infos: PageInfo[], site: Site): number {
  if (!infos.length) return 0;
  console.log(`\n${label}`);
  let failed = 0;
  for (const info of infos.sort((a, b) => a.path.localeCompare(b.path))) {
    const issues = auditPage(info, site);
    if (issues.length) failed++;
    console.log(`  ${issues.length ? "✗" : "✓"} ${info.path}`);
    for (const issue of issues) console.log(`      - ${issue}`);
  }
  return failed;
}

const publishedInfos = [...publishedPaths]
  .filter(wanted)
  .map((path): PageInfo => entries.get(path) ?? { path, kind: "other", keyword: STATIC_KEYWORDS[path] });

const failedPublished = report("PUBLICADAS", publishedInfos, published);
const failedDrafts = report("BORRADORES", drafts, withDrafts);

console.log(
  `\nResultado: ${publishedInfos.length - failedPublished} de ${publishedInfos.length} páginas publicadas sin problemas` +
    (drafts.length ? ` y ${drafts.length - failedDrafts} de ${drafts.length} borradores listos.` : "."),
);
process.exit(failedPublished ? 1 : 0);
