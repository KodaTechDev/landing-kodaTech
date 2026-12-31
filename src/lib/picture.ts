/**
 * Imágenes optimizadas para los componentes React del landing.
 *
 * Los componentes .astro usan <Picture> de astro:assets directamente. Los componentes React
 * no pueden llamar a getImage (es asíncrono), así que las imágenes se procesan aquí,
 * en el servidor, y el componente <Picture> de React solo pinta el resultado.
 *
 * Solo para código de servidor: no lo importes desde una isla (client:*).
 */
import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";
import type { PictureData } from "@/components/Picture";

type Options = {
  /** Anchos a generar, en px. Los mayores que el original se descartan. */
  widths: number[];
  /** Atributo sizes: qué ancho ocupa la imagen en pantalla. */
  sizes: string;
};

/** Genera AVIF y WebP (respaldo) en varios anchos, con width/height del original para evitar saltos de diseño. */
export async function toPicture(src: ImageMetadata, { widths, sizes }: Options): Promise<PictureData> {
  const usable = widths.filter((w) => w <= src.width);
  const finalWidths = usable.length ? usable : [src.width];
  const [avif, webp] = await Promise.all(
    (["avif", "webp"] as const).map((format) => getImage({ src, widths: finalWidths, sizes, format })),
  );
  const largest = Math.max(...finalWidths);
  return {
    sources: [{ type: "image/avif", srcset: avif.srcSet.attribute }],
    src: webp.src,
    srcset: webp.srcSet.attribute,
    sizes,
    width: largest,
    height: Math.round((largest * src.height) / src.width),
  };
}
