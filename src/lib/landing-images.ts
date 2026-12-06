/**
 * Imágenes del landing, optimizadas en el build (AVIF + WebP, varios anchos).
 * Solo para código de servidor: las islas reciben estos datos como props.
 */
import type { ImageMetadata } from "astro";
import { toPicture } from "@/lib/picture";
import { TEAM } from "@/data/team";
import { ALL_PROJECTS, PARTNER_PROJECTS } from "@/data/projects";
import banner from "@/assets/marca/kodatech-banner.png";
import type { PictureData } from "@/components/Picture";

/** Logo horizontal: se muestra a 32–40 px de alto (~160 px de ancho). */
export const BANNER = await toPicture(banner, { widths: [160, 240, 320, 480], sizes: "160px" });

const cache = new Map<ImageMetadata, Promise<PictureData>>();
const once = (src: ImageMetadata, make: () => Promise<PictureData>) => {
  if (!cache.has(src)) cache.set(src, make());
  return cache.get(src)!;
};

/** Fotos del equipo: círculos de 68–72 px. */
const teamEntries = await Promise.all(
  TEAM.filter((m) => m.photo).map(
    async (m) => [m.photo!, await once(m.photo!, () => toPicture(m.photo!, { widths: [72, 144, 216], sizes: "72px" }))] as const,
  ),
);
export const TEAM_PHOTOS = new Map<ImageMetadata, PictureData>(teamEntries);

/** Capturas de proyectos: tarjeta de 2 columnas desde md (máx. ~450 px de ancho). */
const projectEntries = await Promise.all(
  [...ALL_PROJECTS, ...PARTNER_PROJECTS].flatMap((p) => [
    ...(p.image
      ? [
          once(p.image.src, () =>
            toPicture(p.image!.src, { widths: [400, 600, 900, 1200], sizes: "(min-width: 768px) 450px, calc(100vw - 96px)" }),
          ).then((pic) => [p.image!.src, pic] as const),
        ]
      : []),
    ...(p.logo
      ? [once(p.logo, () => toPicture(p.logo!, { widths: [16, 32, 48], sizes: "14px" })).then((pic) => [p.logo!, pic] as const)]
      : []),
  ]),
);
export const PROJECT_IMAGES = new Map<ImageMetadata, PictureData>(projectEntries);
