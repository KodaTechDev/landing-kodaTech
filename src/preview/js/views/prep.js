// Vistas de personalización: descubrimiento, configuración y propuesta.
import { api, esc, icon, toast, attempt, modal, options, date, dec } from '../util.js';

const base = (ctx) => `/companies/${ctx.company.id}`;
const ALL_METHODS = ['Efectivo', 'Tarjeta de débito', 'Tarjeta de crédito', 'Transferencia', 'Pago móvil', 'Zelle'];
const RECEIPTS = ['Factura fiscal', 'Nota de entrega', 'Ticket'];
const COLORS = ['#0D274F', '#127C6B', '#B4471A', '#1F7A3A', '#6B2E5F', '#1B5FA8', '#8A1C2B', '#3A3F4B'];
const list = (v) => String(v || '').split(',').map((x) => x.trim()).filter(Boolean);

/** Las respuestas se guardan como JSON { picks: [...], note: '' }; las de texto antiguas siguen sirviendo. */
export function parseAnswer(raw) {
  try {
    const a = JSON.parse(raw);
    if (a && Array.isArray(a.picks)) return { picks: a.picks, note: a.note || '' };
  } catch { /* texto libre */ }
  return { picks: [], note: raw || '' };
}
export const answerText = (raw) => { const a = parseAnswer(raw); return [a.picks.join(', '), a.note].filter(Boolean).join('. '); };

// ====================================================================
// Descubrimiento
// ====================================================================
export async function descubrimiento(el, ctx) {
  const c = ctx.company;
  const questions = await api(`${base(ctx)}/discovery`);
  const answers = Object.fromEntries(questions.map((q) => [q.key, parseAnswer(q.answer)]));
  const moduleName = (k) => ctx.catalog.modules.find((m) => m.key === k)?.name || k;

  el.innerHTML = `
    <div class="disc">
      <div class="disc-list">
        ${questions.map((q, i) => `<section class="disc-q" data-q="${q.key}">
          <h3><span class="num">${i + 1}</span>${esc(q.question)}</h3>
          <div class="chips wrap" role="group" aria-label="${esc(q.question)}">${q.options.map((o) =>
            `<button class="chip" data-pick="${esc(o.label)}" aria-pressed="${answers[q.key].picks.includes(o.label)}">${esc(o.label)}</button>`).join('')}</div>
          <input class="input ghost" data-note placeholder="Nota (opcional)" value="${esc(answers[q.key].note)}" aria-label="Nota sobre: ${esc(q.question)}" />
        </section>`).join('')}
      </div>
      <aside class="disc-reco" id="reco" aria-live="polite"></aside>
    </div>`;

  function paintReco() {
    const reasons = {};
    questions.forEach((q) => q.options.forEach((o) => {
      if (o.module && answers[q.key].picks.includes(o.label)) (reasons[o.module] ||= []).push(o.label);
    }));
    const keys = Object.keys(reasons);
    const off = keys.filter((k) => !c.modules.includes(k));
    el.querySelector('#reco').innerHTML = `
      <h3>Te recomendamos</h3>
      ${keys.length ? `<ul class="reco-list">${keys.map((k) => `<li>
          <div><b>${esc(moduleName(k))}</b><small>Porque marcaste: ${esc(reasons[k].join(', ').toLowerCase())}</small></div>
          ${c.modules.includes(k) ? '<span class="pill ok">Activo</span>' : `<button class="btn small" data-activate="${k}">Activar</button>`}
        </li>`).join('')}</ul>
        ${off.length > 1 ? `<button class="btn secondary small" data-activate="${off.join(',')}">Activar todo lo recomendado</button>` : ''}`
      : '<p class="muted small">Marca lo que aplica a tu negocio. Aquí aparecerán los módulos que te conviene activar.</p>'}
      <p class="muted small">La base (inventario, ventas, compras, clientes, reportes y usuarios) siempre está incluida.</p>`;
  }
  paintReco();

  async function save(key) {
    await attempt(() => api(`${base(ctx)}/discovery`, { method: 'PUT', body: { [key]: JSON.stringify(answers[key]) } }));
  }

  el.querySelector('.disc-list').addEventListener('click', (e) => {
    const b = e.target.closest('[data-pick]');
    if (!b) return;
    const key = b.closest('[data-q]').dataset.q;
    const picks = answers[key].picks;
    const i = picks.indexOf(b.dataset.pick);
    if (i >= 0) picks.splice(i, 1); else picks.push(b.dataset.pick);
    b.setAttribute('aria-pressed', i < 0);
    paintReco();
    save(key);
  });
  el.querySelector('.disc-list').addEventListener('change', (e) => {
    if (!e.target.matches('[data-note]')) return;
    const key = e.target.closest('[data-q]').dataset.q;
    answers[key].note = e.target.value;
    save(key);
  });
  el.querySelector('#reco').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-activate]');
    if (!b) return;
    const add = b.dataset.activate.split(',');
    const optional = [...new Set([...c.modules, ...add])].filter((k) => ctx.catalog.modules.find((m) => m.key === k)?.tier === 'opcional');
    const ok = await attempt(() => api(base(ctx), { method: 'PATCH', body: { modules: optional } }));
    if (!ok) return;
    toast(`${add.map(moduleName).join(' y ')} ${add.length > 1 ? 'activados' : 'activado'}. Ya aparece en el menú.`);
    await ctx.reload();
  });
}

// ====================================================================
// Configuración del cliente
// ====================================================================
export async function configuracion(el, ctx) {
  const c = ctx.company;
  const { modules, sectors } = ctx.catalog;
  const sector = sectors.find((s) => s.key === c.sector_key);
  const optional = modules.filter((m) => m.tier === 'opcional');
  const st = {
    modules: new Set(c.modules),
    methods: new Set(c.payment_methods),
    bs: !!c.secondary_currency,
    mode: c.exchange_mode || 'auto',
    receipt: c.receipt_format,
    color: c.brand_color,
  };

  const row = (label, help, control) => `<div class="set-row"><div class="set-label"><b>${label}</b>${help ? `<small>${help}</small>` : ''}</div><div class="set-control">${control}</div></div>`;
  const sw = (attrs, on) => `<label class="switch"><input type="checkbox" ${attrs} ${on ? 'checked' : ''} /><span aria-hidden="true"></span></label>`;
  const rateText = () => st.mode === 'auto'
    ? `<span class="rate-chip"><i class="live"></i>BCV ${dec(c.exchange_rate)}</span> <span class="muted small">Bs. por dólar, se actualiza sola cada día.</span>`
    : `<input class="input num" name="exchange_rate" type="number" step="0.01" min="0" value="${c.exchange_rate ?? ''}" style="width:140px" aria-label="Tasa manual" /> <span class="muted small">Bs. por dólar</span>`;

  el.innerHTML = `<form id="cfg" class="settings">
    <section class="set-group">
      <header><h2>Módulos</h2><p>Lo que ves en tu menú. Inventario, ventas, compras, clientes, reportes y usuarios vienen siempre.</p></header>
      <div class="set-card">${optional.map((m) => row(
        `${esc(m.name)}${sector.default_modules.includes(m.key) ? ` <span class="pill warn">Típico en ${esc(sector.name.toLowerCase())}</span>` : ''}`,
        esc(m.applies_to), sw(`data-module="${m.key}" aria-label="${esc(m.name)}"`, st.modules.has(m.key)))).join('')}</div>
    </section>

    <section class="set-group">
      <header><h2>Cobro</h2><p>Cómo vende y cobra este negocio.</p></header>
      <div class="set-card">
        ${row('Precios también en bolívares', 'Muestra el equivalente en Bs. en la venta y el comprobante.', sw('id="bs" aria-label="Mostrar bolívares"', st.bs))}
        <div id="rate-row" ${st.bs ? '' : 'hidden'}>${row('Tasa de cambio', null, `
          <div class="segmented" role="group" aria-label="Tasa">
            <button type="button" data-mode="auto" aria-pressed="${st.mode === 'auto'}">Automática BCV</button>
            <button type="button" data-mode="manual" aria-pressed="${st.mode === 'manual'}">Manual</button>
          </div>
          <div class="rate-detail" id="rate-detail">${rateText()}</div>`)}</div>
        ${row('IVA', null, `<span class="suffix"><input class="input num" name="tax_rate" type="number" step="0.5" min="0" max="50" value="${c.tax_rate}" aria-label="IVA" /><span>%</span></span>`)}
        ${row('Comprobante', null, `<div class="segmented" role="group" aria-label="Comprobante">${RECEIPTS.map((r) =>
          `<button type="button" data-receipt="${esc(r)}" aria-pressed="${st.receipt === r}">${esc(r)}</button>`).join('')}</div>`)}
        ${row('Medios de pago', null, `<div class="chips wrap">${ALL_METHODS.map((m) =>
          `<button type="button" class="chip" data-method="${esc(m)}" aria-pressed="${st.methods.has(m)}">${esc(m)}</button>`).join('')}</div>`)}
      </div>
    </section>

    <section class="set-group">
      <header><h2>Marca</h2><p>Tu sistema lleva tu nombre y tu color.</p></header>
      <div class="set-card">
        ${row('Nombre', null, `<input class="input" name="name" value="${esc(c.name)}" required />`)}
        ${row('Color', null, `<div class="swatches" id="swatches">${[...new Set([c.brand_color, ...COLORS])].map((hex) =>
          `<button type="button" class="swatch" data-color="${hex}" style="background:${hex}" aria-pressed="${hex.toLowerCase() === st.color.toLowerCase()}" aria-label="Color ${hex}"></button>`).join('')}
          <input type="color" id="custom-color" value="${esc(c.brand_color)}" aria-label="Otro color" /></div>`)}
        ${row('Contacto', null, `<input class="input" name="contact_name" value="${esc(c.contact_name || '')}" />`)}
        ${row('Ciudad', null, `<input class="input" name="city" value="${esc(c.city || '')}" />`)}
      </div>
    </section>

    <details class="set-group set-more">
      <summary><h2>Más opciones</h2><span class="muted small">Unidades, listas de precio, tamaño y alertas</span></summary>
      <div class="set-card">
        ${row('Unidades de venta', 'Separadas por coma.', `<input class="input" name="units" value="${esc(c.units.join(', '))}" />`)}
        ${row('Listas de precio', 'Separadas por coma.', `<input class="input" name="price_lists" value="${esc(c.price_lists.join(', '))}" />`)}
        ${row('Sucursales, cajas y usuarios', null, `<div class="trio">
          <input class="input num" type="number" min="1" name="branches" value="${c.branches}" aria-label="Sucursales" />
          <input class="input num" type="number" min="1" name="registers" value="${c.registers}" aria-label="Cajas" />
          <input class="input num" type="number" min="1" name="seats" value="${c.seats}" aria-label="Usuarios" /></div>`)}
        ${row('Avisar existencias bajas', null, sw('name="alert_low_stock" aria-label="Avisar existencias bajas"', c.alert_low_stock))}
        ${row('Avisar vencimientos con', null, `<span class="suffix"><input class="input num" type="number" min="1" name="alert_expiry_days" value="${c.alert_expiry_days}" aria-label="Días" /><span>días</span></span>`)}
        ${row('Plazo para pagar a crédito', null, `<span class="suffix"><input class="input num" type="number" min="1" name="alert_overdue_days" value="${c.alert_overdue_days}" aria-label="Días" /><span>días</span></span>`)}
      </div>
    </details>

    <div class="save-bar" id="save-bar" hidden>
      <span>Tienes cambios sin guardar.</span>
      <button type="button" class="btn secondary small" id="discard">Descartar</button>
      <button class="btn small">Guardar cambios</button>
    </div>
    <p><button type="button" class="linkish danger-link" id="delete">Eliminar esta empresa</button></p>
  </form>`;

  const form = el.querySelector('#cfg');
  const dirty = () => { el.querySelector('#save-bar').hidden = false; };
  form.addEventListener('input', dirty);
  form.addEventListener('change', (e) => {
    if (e.target.dataset.module) st.modules[e.target.checked ? 'add' : 'delete'](e.target.dataset.module);
    if (e.target.id === 'bs') { st.bs = e.target.checked; el.querySelector('#rate-row').hidden = !st.bs; }
    if (e.target.id === 'custom-color') { st.color = e.target.value; paintSwatches(); }
    dirty();
  });
  form.addEventListener('click', (e) => {
    const t = e.target.closest('button[type="button"]');
    if (!t) return;
    if (t.dataset.mode) { st.mode = t.dataset.mode; el.querySelector('#rate-detail').innerHTML = rateText(); pressIn(t); dirty(); }
    if (t.dataset.receipt) { st.receipt = t.dataset.receipt; pressIn(t); dirty(); }
    if (t.dataset.method) { const m = t.dataset.method; st.methods[st.methods.has(m) ? 'delete' : 'add'](m); t.setAttribute('aria-pressed', st.methods.has(m)); dirty(); }
    if (t.dataset.color) { st.color = t.dataset.color; paintSwatches(); dirty(); }
  });
  const pressIn = (b) => b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
  function paintSwatches() {
    el.querySelectorAll('#swatches .swatch').forEach((s) => s.setAttribute('aria-pressed', s.dataset.color.toLowerCase() === st.color.toLowerCase()));
    document.documentElement.style.setProperty('--brand', st.color); // vista previa en vivo
  }
  el.querySelector('#discard').addEventListener('click', () => ctx.reload());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const f = new FormData(form);
    const num = (k) => (f.get(k) === '' || f.get(k) == null ? undefined : +f.get(k));
    const body = {
      name: f.get('name'), contact_name: f.get('contact_name'), city: f.get('city'),
      secondary_currency: st.bs ? 'Bs.' : null, exchange_mode: st.mode,
      exchange_source: st.mode === 'manual' ? 'Tasa manual' : 'Tasa oficial del BCV, actualizada automáticamente',
      ...(st.mode === 'manual' && num('exchange_rate') ? { exchange_rate: num('exchange_rate') } : {}),
      tax_rate: num('tax_rate') ?? 0, receipt_format: st.receipt,
      payment_methods: ALL_METHODS.filter((m) => st.methods.has(m)).concat(st.modules.has('credito') ? ['Crédito'] : []),
      units: list(f.get('units')), price_lists: list(f.get('price_lists')),
      branches: num('branches'), registers: num('registers'), seats: num('seats'),
      alert_expiry_days: num('alert_expiry_days'), alert_overdue_days: num('alert_overdue_days'), alert_low_stock: f.get('alert_low_stock') === 'on' ? 1 : 0,
      brand_color: st.color,
      modules: [...st.modules].filter((k) => optional.some((m) => m.key === k)),
    };
    const ok = await attempt(() => api(base(ctx), { method: 'PATCH', body }));
    if (!ok) return;
    toast('Cambios guardados.');
    await ctx.reload();
  });

  el.querySelector('#delete').addEventListener('click', () => modal({
    title: `Eliminar ${c.name}`, submit: 'Eliminar empresa',
    body: '<p>Se borran la empresa y todos sus datos de ejemplo: productos, ventas, clientes y respuestas de descubrimiento. No se puede deshacer.</p>',
    onSubmit: async () => {
      const ok = await attempt(() => api(base(ctx), { method: 'DELETE' }));
      if (!ok) return false;
      toast(`${c.name} eliminada.`);
      location.hash = '#/';
    },
  }));
}

// ====================================================================
// Propuesta imprimible
// ====================================================================
export async function propuesta(el, ctx) {
  const c = ctx.company;
  const { modules, sectors } = ctx.catalog;
  const sector = sectors.find((s) => s.key === c.sector_key);
  const answers = (await api(`${base(ctx)}/discovery`)).filter((a) => answerText(a.answer).trim());
  const active = modules.filter((m) => c.modules.includes(m.key));

  const btn = document.createElement('button');
  btn.className = 'btn'; btn.innerHTML = `${icon('print')}Imprimir o guardar PDF`;
  btn.addEventListener('click', () => window.print());
  ctx.tools.append(btn);

  el.innerHTML = `<article class="proposal">
    <header class="proposal-head">
      <div>
        <p class="muted small">Propuesta preliminar, ${date(new Date().toISOString(), { day: 'numeric', month: 'long', year: 'numeric' })}</p>
        <h1 style="font-size:2rem;margin-top:6px">Sistema de gestión para ${esc(c.name)}</h1>
        <p class="muted" style="margin-top:6px">${esc(sector.name)}${c.city ? ` en ${esc(c.city)}` : ''}. ${c.contact_name ? `Preparado para ${esc(c.contact_name)}.` : ''}</p>
      </div>
      <img src="/kodatech-banner.png" alt="KodaTech" />
    </header>

    ${answers.length ? `<section><h2>Lo que entendimos de su operación</h2>
      <ul class="plain-list">${answers.map((a) => `<li><span class="muted small">${esc(a.question)}</span><br>${esc(answerText(a.answer))}</li>`).join('')}</ul></section>` : ''}

    <section><h2>Módulos propuestos</h2>
      <div class="cols">
        <div><h3 style="margin-bottom:8px">Base</h3><ul class="plain-list">${active.filter((m) => m.tier === 'base').map((m) => `<li><strong style="font-weight:600">${esc(m.name)}</strong><br><span class="muted small">${esc(m.summary)}</span></li>`).join('')}</ul></div>
        <div><h3 style="margin-bottom:8px">Para su negocio</h3>${active.some((m) => m.tier === 'opcional')
          ? `<ul class="plain-list">${active.filter((m) => m.tier === 'opcional').map((m) => `<li><strong style="font-weight:600">${esc(m.name)}</strong><br><span class="muted small">${esc(m.summary)}</span></li>`).join('')}</ul>`
          : '<p class="muted">Con la base es suficiente para empezar.</p>'}
          <h3 style="margin:18px 0 8px">Particularidades de ${esc(sector.name.toLowerCase())}</h3>
          <ul class="plain-list">${sector.particularities.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
        </div>
      </div>
    </section>

    <section><h2>Configuración inicial</h2>
      <div class="table-wrap"><table><tbody>
        <tr><td class="muted">Moneda</td><td>${esc(c.currency)} (${esc(c.currency_symbol)})${c.secondary_currency ? `, con equivalente en ${esc(c.secondary_currency)}. ${esc(c.exchange_source || '')}` : ''}</td></tr>
        <tr><td class="muted">Impuesto y comprobante</td><td>${esc(c.tax_name)} ${c.tax_rate}%, ${esc(c.receipt_format.toLowerCase())}</td></tr>
        <tr><td class="muted">Medios de pago</td><td>${esc(c.payment_methods.join(', '))}</td></tr>
        <tr><td class="muted">Unidades de medida</td><td>${esc(c.units.join(', '))}</td></tr>
        <tr><td class="muted">Listas de precio</td><td>${esc(c.price_lists.join(', '))}</td></tr>
        <tr><td class="muted">Tamaño</td><td>${c.branches} ${c.branches === 1 ? 'sucursal' : 'sucursales'}, ${c.registers} ${c.registers === 1 ? 'caja' : 'cajas'}, ${c.seats} usuarios</td></tr>
      </tbody></table></div>
      <p class="note">Estas variables dependen del país y de la normativa vigente; se confirman en el diagnóstico.</p>
    </section>

    <section><h2>Fuera de esta primera etapa</h2>
      <p class="muted">Contabilidad completa, nómina, tienda en línea e integraciones con otros sistemas. Se pueden sumar después.</p></section>

    <section><h2>Cómo trabajamos</h2>
      <div class="phase-row">
        <div><b>Diagnóstico</b><small>1 semana</small><p class="small" style="margin-top:6px">Analizamos su operación y confirmamos alcance.</p></div>
        <div><b>Diseño</b><small>1 a 2 semanas</small><p class="small" style="margin-top:6px">Arquitectura, prioridades y plan de entregas.</p></div>
        <div><b>Desarrollo</b><small>4 a 12 semanas</small><p class="small" style="margin-top:6px">Sprints de 2 semanas con demo de avance.</p></div>
        <div><b>Lanzamiento</b><small>Continuo</small><p class="small" style="margin-top:6px">Puesta en marcha, capacitación y soporte.</p></div>
      </div>
      <p class="note">Software 100% a la medida, código de su propiedad y sin contratos de permanencia. Contacto: contacto@kodatech.dev</p>
    </section>
  </article>`;
}
