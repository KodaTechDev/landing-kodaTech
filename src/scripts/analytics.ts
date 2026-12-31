/**
 * Consentimiento de cookies, Google Analytics 4 y eventos de conversión.
 * Lo incluye CookieBanner.astro, solo si hay ID de medición (src/lib/analytics.ts).
 *
 * Nada de Google se descarga hasta que el visitante acepta.
 *
 * Eventos:
 *   agendar_consulta  clic en un elemento con data-cta="agendar-consulta"
 *   clic_whatsapp     clic en cualquier enlace a wa.me
 *   generate_lead     formulario enviado con éxito (evento "kt:lead" de ContactForm.tsx)
 * El parámetro "ubicacion" sale de data-cta-location. Nunca se envían datos del formulario.
 */
type Choice = "granted" | "denied";

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

const STORAGE_KEY = "kt-cookies";
/** La decisión se vuelve a pedir pasados 12 meses. */
const MAX_AGE = 365 * 24 * 60 * 60 * 1000;

const banner = document.querySelector<HTMLElement>("[data-cookie-banner]");

if (banner) {
  const gaId = banner.dataset.gaId ?? "";
  const disableKey = `ga-disable-${gaId}`;
  const flags = window as unknown as Record<string, boolean>;
  let choice: Choice | null = null;
  let loaded = false;

  const read = (): Choice | null => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
      const valid = saved && (saved.choice === "granted" || saved.choice === "denied") && Date.now() - saved.date < MAX_AGE;
      return valid ? saved.choice : null;
    } catch {
      return null;
    }
  };

  const save = (value: Choice) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ choice: value, date: Date.now() }));
    } catch {
      // Sin almacenamiento (modo privado): la decisión vale solo para esta página.
    }
  };

  // gtag necesita el objeto `arguments`, no un array.
  function gtag(..._args: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  }

  const loadGa = () => {
    if (!gaId) return;
    flags[disableKey] = false;
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer ?? [];
    // Solo analítica: nada de publicidad ni personalización.
    gtag("consent", "default", {
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });
    gtag("js", new Date());
    gtag("config", gaId, { allow_google_signals: false });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${gaId}`;
    document.head.append(script);
  };

  /** Al retirar el permiso: deja de medir y borra las cookies de Analytics. */
  const stopGa = () => {
    if (!gaId) return;
    flags[disableKey] = true;
    const host = location.hostname.split(".");
    const domains = host.map((_, i) => host.slice(i).join("."));
    for (const cookie of document.cookie.split(";")) {
      const name = cookie.split("=")[0].trim();
      if (!/^_ga(_|$)/.test(name)) continue;
      const expired = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
      document.cookie = expired;
      for (const domain of domains) document.cookie = `${expired}; domain=.${domain}`;
    }
  };

  const track = (event: string, params: Record<string, string> = {}) => {
    if (choice === "granted" && loaded) gtag("event", event, params);
  };

  const decide = (value: Choice) => {
    choice = value;
    save(value);
    banner.hidden = true;
    if (value === "granted") loadGa();
    else stopGa();
  };

  choice = read();
  if (choice === "granted") loadGa();
  else if (choice === null) banner.hidden = false;

  document.addEventListener(
    "click",
    (e) => {
      const target = e.target instanceof Element ? e.target : null;
      if (!target) return;

      const answer = target.closest<HTMLElement>("[data-cookie-choice]");
      if (answer) {
        decide(answer.dataset.cookieChoice as Choice);
        return;
      }
      if (target.closest("[data-cookie-settings]")) {
        banner.hidden = false;
        banner.focus();
        return;
      }

      const cta = target.closest<HTMLElement>('a[href*="//wa.me/"], [data-cta="agendar-consulta"]');
      if (!cta) return;
      const isWhatsApp = cta.dataset.cta !== "agendar-consulta";
      track(isWhatsApp ? "clic_whatsapp" : "agendar_consulta", { ubicacion: cta.dataset.ctaLocation ?? "contenido" });
    },
    // En captura: se registra aunque otro script detenga el clic o cambie de página.
    true,
  );

  window.addEventListener("kt:lead", () => track("generate_lead", { ubicacion: "formulario" }));
}

export {};
