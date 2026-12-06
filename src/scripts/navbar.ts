/**
 * Comportamiento de la barra de navegación (antes era una isla de React):
 * - estilo según el scroll y la sección que queda detrás,
 * - sección activa,
 * - menú móvil.
 */
import { DESKTOP_LINK, MOBILE_LINK, MOBILE_PANEL, NAV_BASE, NAV_LINKS, NAV_SHELL } from "@/components/landing/navbarStyles";

const header = document.querySelector<HTMLElement>("[data-navbar]");

if (header) {
  const isHome = header.hasAttribute("data-home");
  const shell = header.querySelector<HTMLElement>("[data-nav-shell]")!;
  const toggle = header.querySelector<HTMLButtonElement>("[data-nav-toggle]")!;
  const panel = header.querySelector<HTMLElement>("[data-nav-panel]")!;
  const desktopLinks = [...header.querySelectorAll<HTMLElement>("[data-nav-link]")];
  const mobileLinks = [...header.querySelectorAll<HTMLElement>("[data-nav-section]")];

  const cls = (s: string) => s.split(/\s+/).filter(Boolean);
  const swap = (el: Element, on: boolean, onCls: string, offCls: string) => {
    el.classList.remove(...cls(on ? offCls : onCls));
    el.classList.add(...cls(on ? onCls : offCls));
  };

  /** Hero / Nosotros detrás del nav → barra opaca. Un poco de margen arriba del borde de #about. */
  const overDarkSection = (sampleY = 52) => {
    const hero = document.getElementById("hero");
    if (hero) {
      const r = hero.getBoundingClientRect();
      if (r.top <= sampleY && r.bottom >= sampleY) return true;
    }
    const about = document.getElementById("about");
    if (about) {
      const r = about.getBoundingClientRect();
      if (r.top <= sampleY + 8 && r.bottom >= sampleY) return true;
    }
    return false;
  };

  const activeSection = () => {
    const y = window.scrollY;
    const offset = Math.min(window.innerHeight * 0.22, 160);
    let current: string | null = null;
    for (const { id } of NAV_LINKS) {
      const el = document.getElementById(id);
      if (el && y + offset >= el.getBoundingClientRect().top + y) current = id;
    }
    return current;
  };

  let lastShell = "";
  let lastActive: string | null | undefined;

  const sync = () => {
    const state = overDarkSection() ? "solid" : window.scrollY > 24 ? "scrolled" : "top";
    if (state !== lastShell) {
      shell.className = `${NAV_BASE} ${NAV_SHELL[state]}`;
      lastShell = state;
    }
    const active = activeSection();
    if (active === lastActive) return;
    lastActive = active;
    for (const a of desktopLinks) {
      const on = isHome && a.dataset.navLink === active;
      swap(a, on, DESKTOP_LINK.active, DESKTOP_LINK.inactive);
      swap(a.querySelector("[data-nav-bar]")!, on, "opacity-100", "opacity-0");
    }
    for (const b of mobileLinks) {
      const on = b.dataset.navSection === active;
      swap(b, on, MOBILE_LINK.active, MOBILE_LINK.inactive);
      swap(b.querySelector("[data-nav-bar]")!, on, "opacity-100", "opacity-0");
      if (on) b.setAttribute("aria-current", "true");
      else b.removeAttribute("aria-current");
    }
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      sync();
    });
  };
  sync();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });

  const setOpen = (open: boolean) => {
    swap(panel, open, MOBILE_PANEL.open, MOBILE_PANEL.closed);
    panel.setAttribute("aria-hidden", String(!open));
    panel.toggleAttribute("inert", !open);
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
    toggle.querySelector("[data-icon-open]")!.classList.toggle("hidden", open);
    toggle.querySelector("[data-icon-close]")!.classList.toggle("hidden", !open);
  };
  toggle.addEventListener("click", () => setOpen(toggle.getAttribute("aria-expanded") !== "true"));

  /** Scroll fiable en móvil (evita scrollIntoView roto en algunos WebKit tras cerrar el menú). */
  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const reserve = Math.min(100, Math.max(72, Math.round(window.innerHeight * 0.08)));
    const y = el.getBoundingClientRect().top + window.scrollY - reserve;
    window.scrollTo({ top: Math.max(0, y), left: 0, behavior: "smooth" });
    history.replaceState(null, "", `#${id}`);
  };

  for (const b of mobileLinks) {
    b.addEventListener("click", () => {
      const id = b.dataset.navSection!;
      setOpen(false);
      if (!isHome) {
        window.location.href = `/#${id}`;
        return;
      }
      window.setTimeout(() => scrollToSection(id), 120);
    });
  }

  for (const c of header.querySelectorAll<HTMLElement>("[data-nav-contact]")) {
    c.addEventListener("click", () => {
      setOpen(false);
      if (!isHome) {
        window.location.href = "/#contact";
        return;
      }
      document.getElementById("contact")?.scrollIntoView({ behavior: "smooth" });
    });
  }
}
