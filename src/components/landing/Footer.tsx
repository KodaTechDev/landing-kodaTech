import { BrandBannerLogo } from "@/components/landing/BrandBannerLogo";
import { footerSurface } from "@/components/landing/brandSurfaces";
import { BANNER } from "@/lib/landing-images";
import { SHOW_COOKIE_CONSENT } from "@/lib/analytics";

const Footer = () => {
  return (
    <footer className={footerSurface}>
      <div className="container mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-6">
        <a href="#" className="flex items-center pl-1">
          <BrandBannerLogo picture={BANNER} chip="sm" className="rounded-lg" heightClass="h-8 sm:h-9" />
        </a>
        <p className="text-base text-slate-700 text-center sm:text-left max-w-md">
          &copy; {new Date().getFullYear()} KodaTech. Todos los derechos reservados.
          {/* Permite cambiar la decisión sobre las cookies en cualquier momento. */}
          {SHOW_COOKIE_CONSENT && (
            <>
              {" "}
              <button
                type="button"
                data-cookie-settings
                className="font-medium underline underline-offset-4 hover:text-slate-950 transition-colors"
              >
                Cookies
              </button>
            </>
          )}
          {/* Acceso discreto a Preview Koda: la página de prueba vive aparte, en /preview/ */}
          <a
            href="/preview/"
            className="ml-2 inline-block whitespace-nowrap text-xs text-slate-400 hover:text-slate-700 transition-colors"
          >
            Prueba tu negocio
          </a>
        </p>
        <nav aria-label="Pie de página" className="flex items-center gap-6">
          <a href="/blog/" className="text-base font-medium text-slate-700 hover:text-slate-950 transition-colors">
            Blog
          </a>
          <a
            href="mailto:contacto@kodatech.dev"
            className="text-base font-medium text-slate-700 hover:text-slate-950 transition-colors"
          >
            contacto@kodatech.dev
          </a>
        </nav>
      </div>
    </footer>
  );
};

export default Footer;
