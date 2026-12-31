import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandBannerLogo } from "@/components/landing/BrandBannerLogo";
import type { PictureData } from "@/components/Picture";
import { DESKTOP_LINK, MOBILE_LINK, MOBILE_PANEL, NAV_BASE, NAV_LINKS, NAV_SHELL } from "@/components/landing/navbarStyles";

/**
 * Barra de navegación. Se renderiza en el servidor (sin React en el navegador):
 * el scroll, la sección activa y el menú móvil los maneja src/scripts/navbar.ts
 * (se incluye desde SiteHeader.astro).
 */
const Navbar = ({ pathname = "/", logo }: { pathname?: string; logo: PictureData }) => {
  const isHome = pathname === "/";

  return (
    <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none" data-navbar data-home={isHome ? "" : undefined}>
      <div className="container mx-auto px-4 sm:px-6 pt-2 sm:pt-3 pointer-events-auto">
        <nav className={`${NAV_BASE} ${NAV_SHELL.top}`} data-nav-shell>
          <div className="flex items-center justify-between min-h-[3rem] sm:min-h-[3.5rem] py-1 px-3 sm:px-5">
            <a href={isHome ? "#" : "/"} className="flex items-center shrink-0 min-w-0 ml-0.5 sm:ml-1">
              <BrandBannerLogo picture={logo} loading="eager" chip="md" />
            </a>

            <div className="hidden md:flex items-center gap-0.5 translate-y-1 sm:translate-y-1.5">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.id}
                  href={isHome ? link.href : `/${link.href}`}
                  className={`${DESKTOP_LINK.base} ${DESKTOP_LINK.inactive}`}
                  data-nav-link={isHome ? link.id : undefined}
                >
                  <span className="text-[0.9375rem] font-medium leading-tight">{link.label}</span>
                  <span
                    className="mt-1.5 h-[3px] w-8 rounded-full bg-accent transition-opacity duration-200 opacity-0"
                    data-nav-bar
                    aria-hidden
                  />
                </a>
              ))}
            </div>

            <div className="hidden md:flex items-center">
              <Button
                size="sm"
                className="h-9 sm:h-10 rounded-full px-4 sm:px-5 text-sm bg-accent hover:bg-accent/90 text-white font-semibold shadow-md shadow-accent/25"
                data-nav-contact
                data-cta="agendar-consulta"
                data-cta-location="menu"
              >
                Agendar consulta gratis
              </Button>
            </div>

            <button
              type="button"
              className="md:hidden text-slate-800 p-1.5 -mr-1.5"
              aria-label="Abrir menú"
              aria-expanded="false"
              aria-controls="menu-movil"
              data-nav-toggle
            >
              <Menu size={20} data-icon-open />
              <X size={20} className="hidden" data-icon-close />
            </button>
          </div>

          {/* Menú móvil: se despliega con CSS (grid-rows 0fr → 1fr). */}
          <div id="menu-movil" className={`${MOBILE_PANEL.base} ${MOBILE_PANEL.closed}`} aria-hidden="true" inert="" data-nav-panel>
            <div className="min-h-0 overflow-hidden">
              <div className="border-t border-slate-200/70 bg-white/90 backdrop-blur-xl">
                <div className="px-3 pb-3 flex flex-col gap-0.5 pt-1">
                  {NAV_LINKS.map((link) => (
                    <button
                      key={link.id}
                      type="button"
                      className={`${MOBILE_LINK.base} ${MOBILE_LINK.inactive}`}
                      data-nav-section={link.id}
                    >
                      {link.label}
                      <span className="h-[2px] w-8 rounded-full bg-accent ml-0.5 opacity-0" data-nav-bar />
                    </button>
                  ))}
                  <Button
                    size="sm"
                    className="h-10 w-full rounded-full bg-accent hover:bg-accent/90 text-white font-semibold text-sm mt-1"
                    data-nav-contact
                    data-cta="agendar-consulta"
                    data-cta-location="menu-movil"
                  >
                    Agendar consulta gratis
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
