import { api, esc, initials } from '../util.js';
import { topbar, trace } from './shared.js';

/** Empresas de ejemplo que trae la base. Las demás solo las ve quien las creó (desde este navegador). */
const EXAMPLES = ['Farmacia Santa Elena', 'Ferretería El Tornillo'];
const MINE_KEY = 'koda-mine';

export function myPages() {
  try { return JSON.parse(localStorage.getItem(MINE_KEY) || '[]'); } catch { return []; }
}
export function rememberPage(id) {
  try { localStorage.setItem(MINE_KEY, JSON.stringify([...new Set([id, ...myPages()])])); } catch { /* sin almacenamiento */ }
}

export async function renderHome(root) {
  const companies = await api('/companies');
  const mineIds = new Set(myPages());
  const mine = companies.filter((c) => mineIds.has(c.id));
  const examples = companies.filter((c) => EXAMPLES.includes(c.name) && !mineIds.has(c.id));

  const row = (c) => `
    <a class="company-row" href="#/e/${c.id}" style="--brand:${esc(c.brand_color)}">
      <span class="monogram" aria-hidden="true">${esc(initials(c.name))}</span>
      <div><h3>${esc(c.name)}</h3><p class="muted small">${esc(c.sector_name)}${c.city ? `, ${esc(c.city)}` : ''}</p></div>
      <p class="muted small hide-sm">${c.module_count} módulos activos, ${c.product_count} productos de ejemplo</p>
      <div class="hide-sm" title="Pasos del recorrido completados: ${c.steps_done} de 5">
        <div class="dots">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= c.steps_done ? 'on' : ''}"></i>`).join('')}</div>
        <p class="muted small" style="margin-top:4px">${c.steps_done === 5 ? 'Recorrido completo' : `Recorrido ${c.steps_done} de 5`}</p>
      </div>
      <span class="open">Abrir</span>
    </a>`;

  root.innerHTML = `
    ${topbar('home')}
    <section class="hero">
      <div class="hero-inner">
        <div>
          <h1>Mira cómo funcionaría tu negocio con Koda.</h1>
          <p class="lede">Crea tu página de prueba: escribe el nombre de tu negocio, elige qué tipo es y en segundos tienes tu sistema funcionando, con tus colores y datos de ejemplo. Vende, compra, cobra y revisa tus reportes como si ya fuera tuyo.</p>
          <div class="actions">
            <a class="btn" href="#/nueva">Crear mi página de prueba</a>
            <a class="btn secondary" href="#/mapa">Ver qué incluye</a>
          </div>
        </div>
        <div>
          ${trace({ done: [] })}
          <p class="hero-caption">Así se recorre: unos 10 minutos, de la compra al reporte.</p>
        </div>
      </div>
    </section>

    <main class="page">
      <section class="section">
        <div class="section-head">
          <div><h2>Tus páginas de prueba</h2>
          <p>Cada página es un sistema independiente con datos de ejemplo. Crea las que quieras y juega sin miedo: nada de esto toca datos reales.</p></div>
          ${mine.length ? '<a class="btn secondary" href="#/nueva">Crear otra</a>' : ''}
        </div>
        ${mine.length ? `<div class="company-list">${mine.map(row).join('')}</div>` : `
          <div class="empty">
            <h3>Todavía no has creado tu página</h3>
            <p class="muted">Solo necesitas el nombre de tu negocio y el tipo. Tarda unos segundos.</p>
            <a class="btn" href="#/nueva">Crear mi página de prueba</a>
          </div>`}
      </section>

      ${examples.length ? `<section class="section">
        <div class="section-head"><div><h2>O explora un ejemplo</h2>
          <p>Dos negocios distintos sobre la misma base: mira qué cambia entre una farmacia y una ferretería.</p></div></div>
        <div class="company-list">${examples.map(row).join('')}</div>
      </section>` : ''}

      <section class="section">
        <div class="section-head"><div><h2>Cómo sacarle provecho</h2></div></div>
        <div class="how">
          <div><h3>Cuéntanos</h3><p>Responde unas preguntas rápidas sobre cómo trabajas hoy y te recomendamos los módulos que te sirven.</p></div>
          <div><h3>Ajústalo</h3><p>Activa lo que necesitas, tu moneda, impuestos y medios de pago. Lo ves cambiar al instante.</p></div>
          <div><h3>Pruébalo</h3><p>Haz una venta, recibe mercancía y mira el reporte del día. Al final, guarda la propuesta con lo que elegiste.</p></div>
        </div>
      </section>
      <p class="muted small" style="margin-top:56px">Esta es una página de prueba con datos de ejemplo. Tu sistema real lo diseñamos contigo, a la medida de tu negocio. <a href="/" class="linkish">Volver a kodatech.dev</a></p>
    </main>`;
}
