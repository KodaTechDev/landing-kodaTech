/**
 * <picture> con AVIF + WebP para componentes React. Los datos se generan en el servidor
 * con toPicture() (src/lib/picture.ts). Se puede usar también dentro de islas.
 */
export type PictureData = {
  sources: { type: string; srcset: string }[];
  /** Respaldo WebP. */
  src: string;
  srcset: string;
  sizes: string;
  width: number;
  height: number;
};

type Props = {
  picture: PictureData;
  /** Texto alternativo obligatorio. Usa "" solo si la imagen es decorativa. */
  alt: string;
  /** "lazy" por defecto; "eager" solo para la imagen principal visible al cargar. */
  loading?: "lazy" | "eager";
  fetchPriority?: "high" | "low" | "auto";
  className?: string;
};

export function Picture({ picture, alt, loading = "lazy", fetchPriority, className }: Props) {
  return (
    <picture>
      {picture.sources.map((s) => (
        <source key={s.type} type={s.type} srcSet={s.srcset} sizes={picture.sizes} />
      ))}
      <img
        src={picture.src}
        srcSet={picture.srcset}
        sizes={picture.sizes}
        width={picture.width}
        height={picture.height}
        alt={alt}
        loading={loading}
        decoding="async"
        // React 18 no reconoce fetchPriority en camelCase: se pasa en minúsculas.
        {...(fetchPriority ? { fetchpriority: fetchPriority } : {})}
        className={className}
      />
    </picture>
  );
}
