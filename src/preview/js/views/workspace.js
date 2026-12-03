import { api, esc, icon, initials, toast, dec, date } from '../util.js';
import { state } from '../app.js';
import { STEPS } from './shared.js';
import * as mod from './modules.js';
import * as prep from './prep.js';

/**
 * El sistema de cada empresa se ve como el producto final: menú, barra superior y la pantalla.
 * El recorrido, los roles, las preguntas y la propuesta viven en la guía,
 * un panel aparte que se abre con el botón "Guía" de la barra superior.
 */
const VIEWS = {
  resumen:        { title: 'Inicio', talk: 'Lo primero que ves al entrar: ventas de hoy, margen, pendientes y, abajo, el mapa de tu sistema con lo que tienes activo y lo que puedes sumar.', render: mod.resumen },
  ventas:         { title: 'Vender', talk: 'Busca o toca un producto, ajusta cantidades y cobra. Puedes crear a tu cliente ahí mismo. El inventario baja solo y el total sale también en bolívares con la tasa BCV del día.', render: mod.ventas },
  cotizaciones:   { title: 'Cotizaciones', talk: '"Nueva cotización" abre el punto de venta en modo presupuesto. Cuando tu cliente acepta, la conviertes en venta con un clic, de contado o a crédito.', render: mod.cotizaciones },
  caja:           { title: 'Caja', talk: 'Fondo inicial, lo cobrado en efectivo durante el turno y el cuadre al cierre.', render: mod.caja },
  inventario:     { title: 'Inventario', talk: 'Qué hay, qué falta reponer y qué está por vencer. Ajuste por conteo físico e historial de cada producto.', render: mod.inventario },
  lotes:          { title: 'Vencimientos', talk: 'Qué está por vencer y en qué lote, ordenado del más urgente.', render: mod.lotes },
  compras:        { title: 'Compras', talk: 'Se trabaja por factura del proveedor: número, fecha y productos. Si la mercancía ya llegó, el inventario sube al guardar.', render: mod.compras },
  clientes:       { title: 'Clientes', talk: 'Contacto, historial de compras, lo que debe y notas de cada cliente. Se agregan aquí o desde Vender.', render: mod.clientes },
  credito:        { title: 'Por cobrar', talk: 'Quién debe y cuánto. El abono se registra por cliente y se aplica solo a sus ventas más antiguas.', render: mod.credito },
  reportes:       { title: 'Reportes', talk: 'Tus ventas, lo que se está acabando y cuánto ganas, en una sola pantalla.', render: mod.reportes },
  sucursales:     { title: 'Sucursales', talk: 'Puntos de venta y almacenes del negocio.', render: mod.sucursales },
  usuarios:       { title: 'Usuarios', talk: 'Cada persona de tu equipo ve solo lo que necesita. Pruébalo con "Ver el sistema como" en esta guía.', render: mod.usuarios },
  configuracion:  { title: 'Configuración', talk: 'Ajusta tu sistema: módulos, cobro, tasa y marca. Los cambios se ven al instante.', render: prep.configuracion },
  descubrimiento: { title: 'Descubrimiento', talk: 'Cuéntanos cómo trabajas hoy. Según lo que marques, te recomendamos qué módulos activar.', render: prep.descubrimiento, seller: true },
  propuesta:      { title: 'Propuesta', talk: 'Un resumen de lo que elegiste, para imprimir o guardar en PDF.', render: prep.propuesta, seller: true },
};

/** Orden del menú: como lo usaría el negocio, con los módulos opcionales en su lugar natural. */
const NAV = ['resumen', 'ventas', 'cotizaciones', 'caja', 'inventario', 'lotes', 'compras', 'clientes', 'credito', 'reportes', 'sucursales', 'usuarios'];
const SELLER = ['descubrimiento', 'propuesta'];

const roleKey = (id) => `koda-role-${id}`;
const getRole = (id) => { try { return sessionStorage.getItem(roleKey(id)) || 'Dueño'; } catch { return 'Dueño'; } };
const setRole = (id, r) => { try { sessionStorage.setItem(roleKey(id), r); } catch { /* sin almacenamiento */ } };
const guideKey = 'koda-guide-open';
const guideOpen = () => { try { return sessionStorage.getItem(guideKey) === '1'; } catch { return false; } };
const setGuideOpen = (v) => { try { sessionStorage.setItem(guideKey, v ? '1' : '0'); } catch { /* sin almacenamiento */ } };

export async function renderWorkspace(root, id, view) {
  const company = await api(`/companies/${id}`);
  document.documentElement.style.setProperty('--brand', company.brand_color); // también para diálogos
  const { roles } = state.catalog;
  const role = getRole(id);
  const access = new Set(roles[role] || roles['Dueño']);
  const enabled = new Set(company.modules);
  const can = (key) => VIEWS[key]?.seller || (access.has(key) && (key === 'resumen' || key === 'configuracion' || enabled.has(key)));
  const person = role === 'Dueño' ? (company.contact_name || 'Dueño') : role === 'Cajero' ? 'Caja 1' : role;

  const navLink = (key) => can(key) && key in VIEWS
    ? `<a href="#/e/${id}/${key}" ${key === view ? 'aria-current="page"' : ''}>${icon(key)}<span>${esc(VIEWS[key].title)}</span></a>` : '';

  const rateChip = company.secondary_currency && company.exchange_rate
    ? `<span class="rate-chip" title="${company.rate_info?.mode === 'auto' ? `Tasa oficial BCV${company.rate_info.updated_at ? `, ${esc(date(company.rate_info.updated_at.slice(0, 10), { day: 'numeric', month: 'long' }))}` : ''}` : 'Tasa manual'}">
        <i class="${company.rate_info?.mode === 'auto' ? 'live' : ''}"></i>${company.rate_info?.mode === 'auto' ? 'BCV' : 'Tasa'} ${dec(company.exchange_rate)}</span>` : '';

  root.innerHTML = `
    <div class="ws ${guideOpen() ? 'guide-open' : ''}" style="--brand:${esc(company.brand_color)}">
      <aside class="ws-side" aria-label="Menú de ${esc(company.name)}">
        <div class="ws-company">
          <span class="monogram" aria-hidden="true">${esc(initials(company.name))}</span>
          <div><b>${esc(company.name)}</b><small>${esc(company.city || company.sector_name)}</small></div>
        </div>
        <nav class="ws-nav">${NAV.map(navLink).join('')}</nav>
        <div class="ws-nav ws-nav-bottom">${navLink('configuracion')}</div>
        <div class="ws-user">
          <span class="avatar">${esc(initials(person))}</span>
          <div><b>${esc(person)}</b><small>${esc(role)}</small></div>
        </div>
      </aside>

      <div class="ws-body">
        <header class="ws-top">
          <button class="btn ghost icon-only" id="nav-toggle" aria-label="Abrir menú">${icon('menu')}</button>
          <h1>${esc(VIEWS[view]?.title || '')}</h1>
          <div class="ws-top-right">
            ${rateChip}
            <span class="muted small hide-sm">${esc(new Date().toLocaleDateString('es-VE', { weekday: 'long', day: 'numeric', month: 'long' }))}</span>
            <div class="tools" id="tools"></div>
          </div>
          <button class="guide-fab" id="guide-fab" aria-expanded="${guideOpen()}" aria-controls="guide" title="Guía: recorrido, roles y propuesta">
            <span class="guide-dots" id="fab-dots"></span><span class="hide-sm">Guía</span>
          </button>
        </header>
        <main class="ws-main"><div id="view"></div></main>
      </div>

      <aside class="guide" id="guide" aria-label="Guía para recorrer tu sistema"></aside>
    </div>`;

  const ws = root.querySelector('.ws');
  const ctx = {
    company,
    catalog: state.catalog,
    role,
    tools: root.querySelector('#tools'),
    go: (v) => { location.hash = `#/e/${id}/${v}`; },
    /** Recarga la empresa; si se completó un paso del recorrido, la guía lo refleja. */
    async refreshJourney() {
      const before = new Set(ctx.company.progress.map((p) => p.step));
      ctx.company = await api(`/companies/${id}`);
      paintGuide();
      const fresh = ctx.company.progress.filter((p) => !before.has(p.step));
      if (fresh.length) {
        const fab = root.querySelector('#guide-fab');
        fab.classList.remove('pulse'); void fab.offsetWidth; fab.classList.add('pulse');
        toast(`Recorrido: ${fresh.map((p) => STEPS[p.step - 1].title).join(' y ')} listo.`, 'step');
      }
    },
    async reload() { await renderWorkspace(root, id, view); },
  };

  function paintGuide() {
    const done = new Set(ctx.company.progress.map((p) => p.step));
    const next = STEPS.find((s) => !done.has(s.n));
    root.querySelector('#fab-dots').innerHTML = STEPS.map((s) => `<i class="${done.has(s.n) ? 'on' : ''}"></i>`).join('');
    root.querySelector('#guide').innerHTML = `
      <header><h2>Tu guía</h2><button class="close" id="guide-close" aria-label="Cerrar guía">×</button></header>
      ${VIEWS[view] ? `<section class="guide-talk"><h3>En esta pantalla</h3><p>${esc(VIEWS[view].talk)}</p></section>` : ''}
      <section>
        <h3>Recorrido</h3>
        <ol class="guide-steps">${STEPS.map((s) => `
          <li class="${done.has(s.n) ? 'done' : next?.n === s.n ? 'next' : ''}">
            <a href="#/e/${id}/${s.view}"><span class="pad">${done.has(s.n) ? '✓' : s.n}</span>
            <span><b>${esc(s.title)}</b><small>${esc(s.text)}</small></span></a></li>`).join('')}
        </ol>
        ${done.size ? '<button class="btn ghost small" id="reset">Reiniciar recorrido</button>' : '<p class="muted small">Cada paso se marca solo cuando ocurre en el sistema.</p>'}
      </section>
      <section>
        <h3>Ver el sistema como</h3>
        <div class="segmented" role="group" aria-label="Rol">${Object.keys(roles).map((r) =>
          `<button data-role="${esc(r)}" aria-pressed="${r === role}">${esc(r)}</button>`).join('')}</div>
      </section>
      <section>
        <h3>Tu propuesta</h3>
        <div class="guide-links">
          ${SELLER.map((k) => `<a href="#/e/${id}/${k}" ${k === view ? 'aria-current="page"' : ''}>${icon(k)}${esc(VIEWS[k].title)}</a>`).join('')}
          <a href="#/e/${id}/configuracion" ${view === 'configuracion' ? 'aria-current="page"' : ''}>${icon('configuracion')}Personalizar</a>
        </div>
      </section>
      <footer><a class="by" href="#/"><img src="/kodatech-banner.png" alt="KodaTech" /> Volver a mis páginas</a></footer>`;

    root.querySelector('#guide-close').addEventListener('click', () => toggleGuide(false));
    root.querySelector('#reset')?.addEventListener('click', async () => {
      await api(`/companies/${id}/progress/reset`, { method: 'POST' });
      ctx.company.progress = [];
      paintGuide();
    });
    root.querySelectorAll('[data-role]').forEach((b) => b.addEventListener('click', () => {
      setRole(id, b.dataset.role);
      const next = roles[b.dataset.role];
      renderWorkspace(root, id, next.includes(view) || VIEWS[view]?.seller ? view : 'resumen');
    }));
  }

  function toggleGuide(open = !ws.classList.contains('guide-open')) {
    ws.classList.toggle('guide-open', open);
    root.querySelector('#guide-fab').setAttribute('aria-expanded', open);
    setGuideOpen(open);
  }

  paintGuide();
  root.querySelector('#guide-fab').addEventListener('click', () => toggleGuide());
  root.querySelector('#nav-toggle').addEventListener('click', () => ws.classList.toggle('nav-open'));
  root.querySelector('.ws-side').addEventListener('click', (e) => { if (e.target.closest('a')) ws.classList.remove('nav-open'); });

  const el = root.querySelector('#view');
  if (!VIEWS[view]) {
    el.innerHTML = `<div class="empty"><h3>Esta pantalla no existe</h3><a class="btn" href="#/e/${id}">Ir al inicio</a></div>`;
    return;
  }
  if (!can(view)) {
    const moduleOff = !enabled.has(view) && !['resumen', 'configuracion'].includes(view);
    el.innerHTML = `<div class="empty">
      <h3>${moduleOff ? 'Este módulo no está activo en esta empresa' : `El rol ${esc(role)} no tiene acceso a esta pantalla`}</h3>
      <p class="muted">${moduleOff ? 'Actívalo en Configuración si lo necesitas.' : 'Cambia el rol en la guía para verla.'}</p>
      <a class="btn" href="#/e/${id}/${moduleOff ? 'configuracion' : 'resumen'}">${moduleOff ? 'Ir a configuración' : 'Ir al inicio'}</a></div>`;
    return;
  }
  el.innerHTML = '<p class="loading">Cargando…</p>';
  await VIEWS[view].render(el, ctx);
}
