import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Animación de entrada sin JavaScript de React.
 *
 * Reemplaza a <motion.*> de framer-motion: el componente se renderiza como HTML estático
 * (el texto queda en el código fuente) y un script mínimo en BaseLayout añade la clase
 * `is-revealed` cuando el elemento entra en pantalla (o al cargar, con trigger="load").
 * La animación es CSS (keyframes `kt-reveal` en src/index.css). Sin JS, el contenido se ve igual.
 */
type RevealProps = {
  as?: ElementType;
  /** Desplazamiento inicial en px (equivale a initial={{ x }} de framer-motion). */
  x?: number;
  /** Desplazamiento inicial en px (equivale a initial={{ y }} de framer-motion). */
  y?: number;
  /** Retraso en segundos. */
  delay?: number;
  /** Duración en segundos. */
  duration?: number;
  /** "view" = al entrar en pantalla (whileInView). "load" = al cargar la página (animate). */
  trigger?: "view" | "load";
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  [key: string]: unknown;
};

export function Reveal({
  as: Tag = "div",
  x = 0,
  y = 0,
  delay = 0,
  duration = 0.6,
  trigger = "view",
  style,
  children,
  ...rest
}: RevealProps) {
  const vars = {
    "--reveal-x": `${x}px`,
    "--reveal-y": `${y}px`,
    "--reveal-delay": `${delay}s`,
    "--reveal-duration": `${duration}s`,
  } as CSSProperties;

  return (
    <Tag data-reveal={trigger} style={{ ...vars, ...style }} {...rest}>
      {children}
    </Tag>
  );
}
