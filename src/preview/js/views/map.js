import { esc, icon, options } from '../util.js';
import { state } from '../app.js';
import { topbar } from './shared.js';

const VARIABLES = [
  'Moneda o monedas de precio y cobro, y cómo se actualiza el tipo de cambio si hay más de una.',
  'Impuestos y formato del comprobante.',
  'Medios de pago que el negocio acepta.',
  'Unidades de medida y equivalencias.',
  'Listas de precio: público, mayorista, cuenta de cliente.',
  'Número de sucursales, almacenes, cajas y usuarios.',
  'Alertas: existencias mínimas, vencimientos, cuentas vencidas.',
];

const OUT_OF_SCOPE = ['Contabilidad completa', 'Nómina', 'Tienda en línea', 'Integraciones con otros sistemas'];

export async function renderMap(root, pair = ['farmacia', 'ferreteria']) {
  const { modules, sectors, questions } = state.catalog;
  const base = modules.filter((m) => m.tier === 'base');
  const opt = modules.filter((m) => m.tier === 'opcional');
  const [a, b] = pair.map((k) => sectors.find((s) => s.key === k));
  const baseNames = base.map((m) => m.name);

  const cell = (m) => `<div class="module-cell ${m.tier === 'opcional' ? 'opt' : ''}">
    <span class="icon">${icon(m.key)}</span>
    <h3>${esc(m.name)}</h3>
    <p>${esc(m.summary)}</p>
    ${m.applies_to ? `<p class="when">${esc(m.applies_to)}</p>` : ''}
  </div>`;

  const row = (label, field) => `<tr><td class="muted">${label}</td><td>${esc(a[field])}</td><td>${esc(b[field])}</td></tr>`;
  const sectorOpts = sectors.map((s) => [s.key, s.name]);

  root.innerHTML = `
    ${topbar('mapa')}
    <main class="page">
      <div class="map-intro">
        <h1>Qué incluye tu sistema</h1>
        <p>Casi todos los negocios con productos físicos necesitan la misma base. Lo que cambia de un rubro a otro es el detalle: cómo mides, cómo controlas y qué documento te importa. Eso es lo que adaptamos a ti.</p>
      </div>

      <section class="section">
        <div class="section-head"><div><h2>La base</h2><p>La usa casi cualquier comercio. Viene activa desde el primer día.</p></div></div>
        <div class="modules-grid">${base.map(cell).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><div><h2>Módulos que dependen del negocio</h2><p>Frecuentes, pero opcionales. Los activas según cómo trabajas.</p></div></div>
        <div class="modules-grid">${opt.map(cell).join('')}</div>
      </section>

      <section class="section">
        <div class="section-head"><div><h2>Mismo inventario, distinto detalle</h2>
          <p>Compara dos sectores para mostrar qué es común y qué se adapta.</p></div></div>
        <div class="sector-pick">
          <select class="input" style="width:auto" data-pick="0" aria-label="Primer sector">${options(sectorOpts, a.key)}</select>
          <span class="muted">frente a</span>
          <select class="input" style="width:auto" data-pick="1" aria-label="Segundo sector">${options(sectorOpts, b.key)}</select>
        </div>
        <div class="venn">
          <div class="side"><h3>Particularidades de ${esc(a.name.toLowerCase())}</h3><ul>${a.particularities.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
          <div class="common"><h3>En común</h3><ul>${baseNames.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
          <div class="side"><h3>Particularidades de ${esc(b.name.toLowerCase())}</h3><ul>${b.particularities.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>
        </div>
        <div class="table-wrap" style="margin-top:14px"><table>
          <thead><tr><th></th><th>${esc(a.name)}</th><th>${esc(b.name)}</th></tr></thead>
          <tbody>
            ${row('Unidad de venta', 'sale_unit')}
            ${row('Control propio', 'own_control')}
            ${row('Registro especial', 'special_record')}
            ${row('Documento clave', 'key_document')}
          </tbody></table></div>
        <p class="note">Esquema propuesto por el equipo de ventas, pendiente de validar con ingeniería.</p>
      </section>

      <section class="section two-col">
        <div class="panel">
          <h3>Variables que se configuran por cliente</h3>
          <p class="muted small">Cambian según el país, tu negocio y la normativa. Las definimos contigo antes de construir.</p>
          <ul class="plain-list" style="margin-top:8px">${VARIABLES.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
        </div>
        <div class="panel">
          <h3>Preguntas de descubrimiento</h3>
          <p class="muted small">Para la primera conversación. En cada empresa puedes guardar las respuestas.</p>
          <ul class="plain-list" style="margin-top:8px">${questions.map((q) => `<li>${esc(q.question)}<br><span class="muted small">${esc(q.hint)}</span></li>`).join('')}</ul>
        </div>
      </section>

      <section class="section panel">
        <h3>Fuera de la primera demo</h3>
        <p class="muted">No es base y distrae del recorrido. Se conversa después, como parte del diseño a la medida.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">${OUT_OF_SCOPE.map((o) => `<span class="pill">${esc(o)}</span>`).join('')}</div>
      </section>
    </main>`;

  root.querySelectorAll('[data-pick]').forEach((sel) => sel.addEventListener('change', () => {
    const next = [...pair];
    next[+sel.dataset.pick] = sel.value;
    const y = window.scrollY;
    renderMap(root, next).then(() => window.scrollTo(0, y));
  }));
}
