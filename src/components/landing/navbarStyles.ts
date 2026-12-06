/**
 * Clases de la barra de navegación que cambian con el scroll y el menú móvil.
 * Las comparten el HTML (Navbar.tsx, renderizado en el servidor) y el script (src/scripts/navbar.ts).
 */
export const NAV_LINKS = [
  { label: "Servicios", href: "#solutions", id: "solutions" },
  { label: "Proceso", href: "#process", id: "process" },
  { label: "Nosotros", href: "#about", id: "about" },
  { label: "Proyectos", href: "#projects", id: "projects" },
] as const;

/**
 * solid = sobre hero / nosotros: degradado gris OPACO (sin alpha en el relleno).
 * scrolled / top = cristal sobre secciones claras.
 *
 * Importante: NO usar transition-all — animar background deja el nav semitransparente
 * un instante y se ve el azul oscuro de la página (flash).
 */
export const NAV_SHELL = {
  solid:
    "border-slate-300/90 bg-gradient-to-br from-[#f3f4f6] via-[#eceef2] to-[#e2e5ea] ring-1 ring-slate-200/90 shadow-[0_10px_36px_rgb(15_23_42/0.10),inset_0_1px_0_rgb(255_255_255/1)] backdrop-blur-none",
  scrolled:
    "backdrop-blur-2xl backdrop-saturate-150 border-slate-300/60 bg-gradient-to-br from-white/[0.62] via-slate-100/[0.48] to-slate-200/[0.38] ring-1 ring-white/40 shadow-[0_8px_32px_rgb(15_23_42/0.08),inset_0_1px_0_rgb(255_255_255/0.65)]",
  top: "backdrop-blur-2xl backdrop-saturate-150 border-slate-300/50 bg-gradient-to-br from-white/[0.48] via-slate-100/[0.32] to-slate-200/[0.26] ring-1 ring-white/35 shadow-[0_8px_32px_rgb(15_23_42/0.06),inset_0_1px_0_rgb(255_255_255/0.55)]",
};

export const NAV_BASE =
  "mx-auto max-w-5xl rounded-xl md:rounded-full transition-[border-color,box-shadow,ring-color] duration-200 ease-out";

export const DESKTOP_LINK = {
  base: "flex flex-col items-center px-3 py-1.5 rounded-xl transition-colors min-w-[5.5rem]",
  active: "text-slate-900 bg-white/55 ring-1 ring-slate-200/60",
  inactive: "text-slate-700 hover:text-slate-950 hover:bg-white/35",
};

export const MOBILE_LINK = {
  base: "w-full text-left touch-manipulation appearance-none bg-transparent text-[0.9375rem] font-medium py-2.5 px-2 rounded-lg flex flex-col gap-1 border-0 border-l-[3px] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35 focus-visible:ring-offset-2 focus-visible:ring-offset-white/90",
  active: "text-slate-900 bg-white/80 border-accent",
  inactive: "text-slate-700 border-transparent hover:bg-white/50",
};

export const MOBILE_PANEL = {
  base: "md:hidden grid transition-[grid-template-rows,opacity] duration-200",
  open: "grid-rows-[1fr] opacity-100",
  closed: "grid-rows-[0fr] opacity-0",
};
