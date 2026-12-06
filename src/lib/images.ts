import { getImage } from "astro:assets";
import type { ImageMetadata } from "astro";

/**
 * Versión 1200×630 (JPEG) de una imagen local para Open Graph / Twitter y el schema.
 * Las redes sociales no siempre aceptan WebP/AVIF, por eso se usa JPEG.
 */
export async function socialImage(src: ImageMetadata, alt: string) {
  const img = await getImage({ src, width: 1200, height: 630, fit: "cover", format: "jpg" });
  return { src: img.src, width: 1200, height: 630, alt };
}

/** Datos de una imagen local para el schema (ImageObject). */
export const schemaImage = (src: ImageMetadata, alt?: string) => ({
  src: src.src,
  width: src.width,
  height: src.height,
  alt,
});
