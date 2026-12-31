import { api, esc, icon, initials, attempt, toast } from '../util.js';
import { state } from '../app.js';
import { topbar } from './shared.js';
import { rememberPage } from './home.js';

const COLORS = ['#0D274F', '#127C6B', '#B4471A', '#1F7A3A', '#6B2E5F', '#1B5FA8', '#8A1C2B', '#3A3F4B'];
const ALL_METHODS = ['Efectivo', 'Tarjeta de débito', 'Tarjeta de crédito', 'Transferencia', 'Pago móvil', 'Zelle', 'Crédito'];

export async function renderBuilder(root) {
  const { sectors, modules } = state.catalog;
  const optional = modules.filter((m) => m.tier === 'opcional');
  const base = modules.filter((m) => m.tier === 'base');

  const s = {
    name: '', contact_name: '', city: 'Caracas', country: 'Venezuela',
    sector_key: 'farmacia', brand_color: null, modules: null, payment_methods: null,
    branches: 1, registers: 1, seats: 3,
  };
  const sector = () => sectors.find((x) => x.key === s.sector_key);
  const color = () => s.brand_color || sector().defaults.brand_color;
  const chosenModules = () => s.modules ?? sector().default_modules;
  const methods = () => s.payment_methods ?? sector().defaults.payment_methods;

  root.innerHTML = `
    ${topbar('nueva')}
    <main class="page">
      <div class="builder">
        <form id="builder" novalidate>
          <div>
            <h1 style="font-size:2rem">Crea tu página de prueba</h1>
            <p class="muted" style="margin-top:6px;max-width:60ch">Con el nombre y el tipo de tu negocio basta. El IVA del 16% y la tasa oficial del BCV ya vienen listos; todo lo demás lo puedes ajustar después.</p>
          </div>

          <section class="step-block">
            <header><h2>1. Tu negocio</h2></header>
            <label class="field"><span>¿Cómo se llama tu negocio?</span><input class="input big-input" name="name" required placeholder="Farmacia La Candelaria" autocomplete="off" /></label>
            <div class="grid-2">
              <label class="field"><span>Tu nombre <i class="muted">(opcional)</i></span><input class="input" name="contact_name" placeholder="Así te saludamos en tu sistema" autocomplete="off" /></label>
              <label class="field"><span>Ciudad</span><input class="input" name="city" value="Caracas" /></label>
            </div>
          </section>

          <section class="step-block">
            <header><h2>2. ¿Qué tipo de negocio es?</h2><p>Traemos los módulos, productos y formas de vender típicas de tu rubro.</p></header>
            <div class="sector-tiles">${sectors.map((x) => `
              <button type="button" class="sector-tile" data-sector="${x.key}" aria-pressed="${x.key === s.sector_key}">
                ${icon(x.key)}<strong>${esc(x.name)}</strong><small>${esc(x.tagline)}</small>
              </button>`).join('')}</div>
          </section>

          <section class="step-block">
            <header><h2>3. El color de tu marca</h2><p>Tu sistema se pinta con tu color, para que se sienta tuyo desde el primer día.</p></header>
            <div class="swatches" id="swatches"></div>
          </section>

          <details class="step-block more-opts">
            <summary><h2>Más opciones</h2><span class="muted small">Módulos, medios de pago y tamaño. Todo se puede cambiar después en Configuración.</span></summary>
            <div class="step-block">
              <p class="small"><strong>Incluidos siempre:</strong> <span class="muted">${base.map((m) => esc(m.name)).join(', ')}.</span></p>
              <div class="toggle-list" id="opt-modules"></div>
              <div class="field"><span>Medios de pago</span><div class="chips wrap" id="methods"></div></div>
              <div class="grid-3">
                <label class="field"><span>Sucursales</span><input class="input" type="number" name="branches" value="1" min="1" max="50" /></label>
                <label class="field"><span>Cajas</span><input class="input" type="number" name="registers" value="1" min="1" max="50" /></label>
                <label class="field"><span>Usuarios</span><input class="input" type="number" name="seats" value="3" min="1" max="200" /></label>
              </div>
            </div>
          </details>

          <div style="display:flex;gap:12px;flex-wrap:wrap">
            <button class="btn" type="submit" id="create">Crear mi página de prueba</button>
            <a class="btn secondary" href="#/">Cancelar</a>
          </div>
        </form>

        <aside class="preview-sticky" aria-label="Vista previa">
          <p class="preview-label">Así se verá tu sistema</p>
          <div id="mock"></div>
          <p class="muted small" id="mock-note"></p>
        </aside>
      </div>
    </main>`;

  const form = root.querySelector('#builder');

  function paintModules() {
    const chosen = new Set(chosenModules());
    const suggested = new Set(sector().default_modules);
    root.querySelector('#opt-modules').innerHTML = optional.map((m) => `
      <label class="toggle">
        <input type="checkbox" data-module="${m.key}" ${chosen.has(m.key) ? 'checked' : ''} />
        <span><strong>${esc(m.name)}</strong>${suggested.has(m.key) ? `<span class="pill warn suggested">Sugerido para ${esc(sector().name.toLowerCase())}</span>` : ''}
        <small>${esc(m.applies_to || m.summary)}</small></span>
      </label>`).join('');
  }

  function paintMethods() {
    const on = new Set(methods());
    root.querySelector('#methods').innerHTML = ALL_METHODS.map((m) =>
      `<button type="button" class="chip" data-method="${esc(m)}" aria-pressed="${on.has(m)}">${esc(m)}</button>`).join('');
  }

  function paintSwatches() {
    const c = color();
    const palette = [...new Set([sector().defaults.brand_color, ...COLORS])];
    root.querySelector('#swatches').innerHTML = palette.map((hex) =>
      `<button type="button" class="swatch" data-color="${hex}" style="background:${hex}" aria-pressed="${hex.toLowerCase() === c.toLowerCase()}" aria-label="Color ${hex}"></button>`).join('') +
      `<label class="check small muted"><input type="color" value="${c}" data-custom aria-label="Otro color" /> Otro</label>`;
  }

  function paintMock() {
    const sec = sector();
    const name = s.name.trim() || 'Tu negocio';
    const enabled = new Set(chosenModules());
    const optOn = optional.filter((m) => enabled.has(m.key));
    const bars = [38, 55, 42, 70, 64, 82, 58];
    root.querySelector('#mock').innerHTML = `
      <div class="mock" style="--brand:${esc(color())}">
        <div class="mock-side">
          <div class="who"><span class="mono">${esc(initials(name))}</span><b>${esc(name)}</b></div>
          <span class="grp">Base</span>
          ${base.map((m) => `<span class="item">${esc(m.name)}</span>`).join('')}
          ${optOn.length ? `<span class="grp">Para este negocio</span>${optOn.map((m) => `<span class="item new">${esc(m.name)}</span>`).join('')}` : ''}
        </div>
        <div class="mock-main">
          <div class="kpis">
            <div>Ventas hoy<b>$1.284</b></div>
            <div>Margen<b>38%</b></div>
            <div>${enabled.has('lotes') ? 'Por vencer' : enabled.has('credito') ? 'Por cobrar' : 'Stock bajo'}<b>${enabled.has('lotes') ? '4' : enabled.has('credito') ? '$2.170' : '3'}</b></div>
          </div>
          <div class="mock-bars">${bars.map((h) => `<i style="height:${h}%"></i>`).join('')}</div>
          <div class="mock-tags">${sec.units.map((u) => `<span>${esc(u)}</span>`).join('')}</div>
          <div class="mock-tags">${methods().map((u) => `<span>${esc(u)}</span>`).join('')}</div>
        </div>
      </div>`;
    root.querySelector('#mock-note').textContent =
      `${sec.name}: ${sec.particularities.join(', ').toLowerCase()}. Te dejamos productos, proveedores, clientes y dos semanas de ventas de ejemplo para que lo pruebes con datos.`;
  }

  const paintAll = () => { paintModules(); paintMethods(); paintSwatches(); paintMock(); };
  paintAll();

  root.querySelectorAll('[data-sector]').forEach((btn) => btn.addEventListener('click', () => {
    s.sector_key = btn.dataset.sector;
    s.modules = null; s.payment_methods = null; s.brand_color = null;
    root.querySelectorAll('[data-sector]').forEach((b) => b.setAttribute('aria-pressed', b === btn));
    paintAll();
  }));

  form.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'name') { s.name = t.value; paintMock(); }
    if (t.dataset.custom !== undefined) { s.brand_color = t.value; paintMock(); }
  });
  form.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.module) { s.modules = [...form.querySelectorAll('[data-module]:checked')].map((x) => x.dataset.module); paintMock(); }
    if (t.dataset.custom !== undefined) paintSwatches();
  });
  root.querySelector('#methods').addEventListener('click', (e) => {
    const b = e.target.closest('[data-method]');
    if (!b) return;
    const on = new Set(methods());
    on[on.has(b.dataset.method) ? 'delete' : 'add'](b.dataset.method);
    s.payment_methods = ALL_METHODS.filter((m) => on.has(m));
    paintMethods(); paintMock();
  });
  root.querySelector('#swatches').addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]');
    if (!b) return;
    s.brand_color = b.dataset.color; paintSwatches(); paintMock();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const name = String(f.get('name') || '').trim();
    if (!name) { form.querySelector('[name="name"]').focus(); toast('Escribe el nombre de la empresa.', 'error'); return; }
    const btn = root.querySelector('#create');
    btn.disabled = true; btn.textContent = 'Creando tu página…';
    const company = await attempt(() => api('/companies', {
      method: 'POST',
      body: {
        name, contact_name: f.get('contact_name'), city: f.get('city'), country: 'Venezuela',
        sector_key: s.sector_key, modules: chosenModules(), payment_methods: methods(), brand_color: color(),
        branches: +f.get('branches'), registers: +f.get('registers'), seats: +f.get('seats'),
      },
    }));
    if (!company) { btn.disabled = false; btn.textContent = 'Crear mi página de prueba'; return; }
    rememberPage(company.id);
    toast(`Listo: ${company.name} ya tiene su página de prueba.`);
    location.hash = `#/e/${company.id}`;
  });
}
