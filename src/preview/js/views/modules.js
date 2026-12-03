// Pantallas funcionales del sistema de cada empresa.
import { api, esc, money, money2, qty, int, dec, pct, plural, date, dateTime, icon, initials, toast, attempt, modal, formData, options } from '../util.js';
import { dailyBars, hbars, ring } from './charts.js';

const base = (ctx) => `/companies/${ctx.company.id}`;
const has = (ctx, key) => ctx.company.modules.includes(key);
const FRACTIONAL = ['metro', 'kilo', 'galón', 'litro'];
const stepFor = (unit) => (FRACTIONAL.includes(unit) ? '0.1' : '1');

function tool(ctx, label, onClick, { secondary = false, iconName = 'plus' } = {}) {
  const b = document.createElement('button');
  b.className = `btn ${secondary ? 'secondary' : ''}`;
  b.innerHTML = `${iconName ? icon(iconName) : ''}${esc(label)}`;
  b.addEventListener('click', onClick);
  ctx.tools.append(b);
  return b;
}

function stockCell(p) {
  const ratio = p.min_stock ? p.stock / (p.min_stock * 2) : 1;
  const cls = p.stock <= 0 ? 'out' : p.stock <= p.min_stock ? 'low' : '';
  return `<span class="stockbar"><i class="${cls}" style="width:${Math.min(100, Math.max(4, ratio * 100))}%"></i></span>
    <span class="num">${qty(p.stock)}</span> <span class="muted small">${esc(p.unit)}</span>`;
}

function expiryPill(p, company) {
  if (!p.expiry) return '<span class="muted">—</span>';
  const days = Math.round((new Date(`${p.expiry}T00:00`) - new Date(new Date().toDateString())) / 864e5);
  const cls = days < 0 ? 'bad' : days <= 30 ? 'bad' : days <= company.alert_expiry_days ? 'warn' : 'ok';
  const text = days < 0 ? 'Vencido' : days === 0 ? 'Vence hoy' : `${days} días`;
  return `<span class="pill ${cls}">${text}</span> <span class="muted small">${date(p.expiry, { day: 'numeric', month: 'short', year: '2-digit' })}</span>`;
}

// ====================================================================
// Inicio
// ====================================================================
const MODULE_BLURB = {
  inventario: 'Existencias, mínimos y ajustes',
  ventas: 'Punto de venta y comprobantes',
  compras: 'Facturas de proveedores',
  clientes: 'Fichas e historial',
  reportes: 'Ventas, margen y existencias',
  usuarios: 'Roles y permisos',
  credito: 'Ventas a crédito y abonos',
  sucursales: 'Locales y almacenes',
  cotizaciones: 'Presupuestos que pasan a venta',
  lotes: 'Lotes y fechas de vencimiento',
  caja: 'Apertura, cobros y cierre',
};

export async function resumen(el, ctx) {
  const c = ctx.company;
  if (has(ctx, 'ventas') && ['Dueño', 'Administrador', 'Cajero'].includes(ctx.role)) {
    const a = document.createElement('a');
    a.className = 'btn'; a.href = `#/e/${c.id}/ventas`; a.innerHTML = `${icon('plus')}Nueva venta`;
    ctx.tools.append(a);
  }
  const [r, purchases] = await Promise.all([api(`${base(ctx)}/report`), api(`${base(ctx)}/purchases`)]);
  const pending = purchases.filter((p) => p.status === 'ordenada');
  const owner = ['Dueño', 'Administrador'].includes(ctx.role);

  const alerts = [];
  if (pending.length) alerts.push(['info', `${pending.length === 1 ? 'Una factura de compra espera' : `${pending.length} facturas de compra esperan`} que llegue la mercancía.`, 'compras', 'Ver compras']);
  if (c.alert_low_stock && r.low_stock.length) alerts.push(['warn', `${r.low_stock.length === 1 ? 'Un producto está' : `${r.low_stock.length} productos están`} en o por debajo del mínimo: ${r.low_stock.slice(0, 3).map((p) => p.name).join(', ')}${r.low_stock.length > 3 ? '…' : '.'}`, 'inventario', 'Ver inventario']);
  if (has(ctx, 'lotes') && r.expiring.length) alerts.push(['bad', `${r.expiring.length} productos vencen en los próximos ${c.alert_expiry_days} días.`, 'lotes', 'Ver vencimientos']);
  if (has(ctx, 'credito') && r.receivables.count) alerts.push([r.receivables.overdue ? 'bad' : 'info', `${money(r.receivables.total, c)} por cobrar en ${plural(r.receivables.count, 'venta', 'ventas')} a crédito${r.receivables.overdue ? `, ${r.receivables.overdue} vencidas` : ''}.`, 'credito', 'Ver cuentas']);

  const mods = ctx.catalog.modules;
  const active = mods.filter((m) => c.modules.includes(m.key));
  const available = mods.filter((m) => !c.modules.includes(m.key));

  el.innerHTML = `
    <div class="stack">
      <div class="kpis">
        <div class="kpi accent"><span>Ventas de hoy</span><b>${money(r.today.total, c)}</b><small>${plural(r.today.count, 'venta', 'ventas')}${money2(r.today.total, c) ? `, ${money2(r.today.total, c)}` : ''}</small></div>
        <div class="kpi"><span>Últimos 14 días</span><b>${money(r.period.total, c)}</b><small>${plural(r.period.count, 'venta', 'ventas')}</small></div>
        <div class="kpi"><span>Margen bruto</span><b>${pct(r.margin.pct)}</b><small>${money(r.margin.profit, c)} de ganancia</small></div>
        ${has(ctx, 'credito')
          ? `<div class="kpi"><span>Por cobrar</span><b>${money(r.receivables.total, c)}</b><small>${plural(r.receivables.count, 'cuenta abierta', 'cuentas abiertas')}</small></div>`
          : `<div class="kpi"><span>Inventario a costo</span><b>${money(r.inventory_value.cost, c)}</b><small>${money(r.inventory_value.retail, c)} a precio de venta</small></div>`}
      </div>
      <div class="two-col" style="grid-template-columns:1.6fr 1fr">
        <div class="panel"><h3>Ventas por día</h3>${dailyBars(r.series, c, { height: 200 })}</div>
        <div class="panel"><h3>Lo más vendido</h3>${r.top.length ? hbars(r.top.slice(0, 5), { label: (x) => x.name, value: (x) => x.revenue, format: (x) => money(x.revenue, c) }) : '<p class="muted">Aún no hay ventas.</p>'}</div>
      </div>
      <section><h3 class="sec-title">Pendientes</h3>
        <div class="alerts">${alerts.length ? alerts.map(([k, t, v, l]) => `<div class="alert ${k}"><span class="mark"></span><p>${esc(t)}</p><a class="btn secondary small" href="#/e/${c.id}/${v}">${esc(l)}</a></div>`).join('') : '<p class="muted">Todo en orden. No hay pendientes.</p>'}</div>
      </section>
      ${owner ? `<section>
        <div class="sec-head"><h3 class="sec-title">Tu sistema</h3><span class="muted small">${plural(active.length, 'módulo activo', 'módulos activos')}. Todo conectado: lo que vendes baja del inventario, lo que compras lo sube.</span></div>
        <div class="modgrid">
          ${active.map((m) => `<a class="modcard" href="#/e/${c.id}/${m.key}">${icon(m.key)}<b>${esc(m.name)}</b><small>${esc(MODULE_BLURB[m.key] || '')}</small></a>`).join('')}
          ${available.map((m) => `<a class="modcard off" href="#/e/${c.id}/configuracion" title="Activar en Configuración">${icon(m.key)}<b>${esc(m.name)}</b><small>Disponible. Actívalo en Configuración</small></a>`).join('')}
        </div>
      </section>` : ''}
    </div>`;
}

/** Selector de pestañas en la barra superior. */
function segmented(ctx, items, current, onChange) {
  const seg = document.createElement('div');
  seg.className = 'segmented';
  seg.setAttribute('role', 'group');
  seg.innerHTML = items.map(([k, l]) => `<button data-tab="${k}" aria-pressed="${k === current}">${esc(l)}</button>`).join('');
  seg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (!b) return;
    seg.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    onChange(b.dataset.tab);
  });
  ctx.tools.append(seg);
  return seg;
}

const localToday = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD en hora local
const sum = (list, f = (x) => x.total) => list.reduce((t, x) => t + (+f(x) || 0), 0);

// ====================================================================
// Inventario
// ====================================================================
export async function inventario(el, ctx) {
  const c = ctx.company;
  let products = await api(`${base(ctx)}/products`);
  const showLots = has(ctx, 'lotes');
  const filter = { q: '', cat: '', view: 'todos' };
  const daysTo = (d) => Math.round((new Date(`${d}T00:00`) - new Date(new Date().toDateString())) / 864e5);
  const isLow = (p) => p.stock <= p.min_stock;
  const isExpiring = (p) => showLots && p.expiry && daysTo(p.expiry) <= c.alert_expiry_days;
  const cats = [...new Set(products.map((p) => p.category))];

  tool(ctx, 'Nuevo producto', () => newProduct());

  el.innerHTML = `
    <div class="stack">
      <div class="kpis" id="kpis"></div>
      <div class="toolbar">
        <label class="search sm">${icon('search')}<input id="q" type="search" placeholder="Buscar por nombre o código" aria-label="Buscar producto" autocomplete="off" /></label>
        <div class="chips" id="views" role="group" aria-label="Mostrar"></div>
        <select class="input" id="cat" style="width:auto" aria-label="Categoría"><option value="">Todas las categorías</option>${options(cats)}</select>
      </div>
      <div class="table-wrap"><table>
        <thead><tr><th>Producto</th><th>Existencia</th><th class="r">Precio</th>${showLots ? '<th>Vencimiento</th>' : ''}<th></th></tr></thead>
        <tbody id="rows"></tbody></table></div>
    </div>`;

  function paintTop() {
    const low = products.filter(isLow).length;
    const exp = products.filter(isExpiring).length;
    el.querySelector('#kpis').innerHTML = `
      <div class="kpi"><span>Productos</span><b>${int(products.length)}</b><small>${plural(cats.length, 'categoría', 'categorías')}</small></div>
      <div class="kpi"><span>Valor del inventario</span><b>${money(sum(products, (p) => p.stock * p.cost), c)}</b><small>a costo, ${money(sum(products, (p) => p.stock * p.price), c)} a precio de venta</small></div>
      <div class="kpi ${low ? 'warn' : ''}"><span>Por reponer</span><b>${int(low)}</b><small>${low ? 'en o bajo el mínimo' : 'Todo sobre el mínimo'}</small></div>
      ${showLots ? `<div class="kpi ${exp ? 'bad' : ''}"><span>Por vencer</span><b>${int(exp)}</b><small>en ${c.alert_expiry_days} días o menos</small></div>` : ''}`;
    const views = [['todos', `Todos (${products.length})`], ['bajo', `Por reponer (${low})`], ...(showLots ? [['vence', `Por vencer (${exp})`]] : [])];
    el.querySelector('#views').innerHTML = views.map(([k, l]) => `<button class="chip" data-view="${k}" aria-pressed="${filter.view === k}">${esc(l)}</button>`).join('');
  }

  function paint() {
    const q = filter.q.trim().toLowerCase();
    const list = products.filter((p) => (!q || `${p.name} ${p.sku}`.toLowerCase().includes(q))
      && (!filter.cat || p.category === filter.cat)
      && (filter.view !== 'bajo' || isLow(p)) && (filter.view !== 'vence' || isExpiring(p)));
    el.querySelector('#rows').innerHTML = list.map((p) => `<tr>
      <td><b class="pn">${esc(p.name)}</b>${p.requires_rx ? ' <span class="pill info">Con récipe</span>' : ''}
        <br><span class="muted small">${esc(p.sku)} · ${esc(p.category)}${p.location ? ` · ${esc(p.location)}` : ''}</span></td>
      <td class="nowrap">${stockCell(p)}<br><span class="muted small">Mínimo ${qty(p.min_stock)}</span></td>
      <td class="r nowrap"><span class="num">${money(p.price, c)}</span><br><span class="muted small">Costo ${money(p.cost, c)}</span></td>
      ${showLots ? `<td class="nowrap">${expiryPill(p, c)}${p.lot ? `<br><span class="muted small">Lote ${esc(p.lot)}</span>` : ''}</td>` : ''}
      <td class="r nowrap"><button class="btn secondary small" data-adjust="${p.id}">Ajustar</button> <button class="btn ghost small" data-moves="${p.id}">Historial</button></td>
    </tr>`).join('') || `<tr><td colspan="6" class="muted" style="text-align:center;padding:32px">Ningún producto coincide.</td></tr>`;
  }
  paintTop(); paint();

  el.querySelector('#q').addEventListener('input', (e) => { filter.q = e.target.value; paint(); });
  el.querySelector('#cat').addEventListener('change', (e) => { filter.cat = e.target.value; paint(); });
  el.querySelector('#views').addEventListener('click', (e) => {
    const b = e.target.closest('[data-view]');
    if (!b) return;
    filter.view = b.dataset.view; paintTop(); paint();
  });

  el.querySelector('#rows').addEventListener('click', async (e) => {
    const adj = e.target.closest('[data-adjust]');
    const mv = e.target.closest('[data-moves]');
    if (adj) {
      const p = products.find((x) => x.id === +adj.dataset.adjust);
      modal({
        title: 'Ajuste por conteo físico',
        body: `<p><strong>${esc(p.name)}</strong></p>
          <p class="muted">El sistema dice que hay <strong>${qty(p.stock)} ${esc(p.unit)}</strong>. Escribe lo que contaste en el estante y la diferencia queda registrada como ajuste.</p>
          <label class="field"><span>Cantidad contada (${esc(p.unit)})</span><input class="input" name="counted" type="number" min="0" step="${stepFor(p.unit)}" value="${p.stock}" required autofocus /></label>`,
        submit: 'Guardar ajuste',
        onSubmit: async (form) => {
          const r = await attempt(() => api(`${base(ctx)}/products/${p.id}/adjust`, { method: 'POST', body: { counted: +formData(form).counted } }));
          if (!r) return false;
          Object.assign(p, r); paintTop(); paint(); toast(`Existencia de ${p.name} ajustada a ${qty(r.stock)} ${p.unit}.`);
        },
      });
    }
    if (mv) {
      const p = products.find((x) => x.id === +mv.dataset.moves);
      const moves = await api(`${base(ctx)}/products/${p.id}/moves`);
      const label = { entrada: 'Entrada', salida: 'Venta', ajuste: 'Ajuste', devolucion: 'Devolución' };
      modal({
        title: `Historial: ${p.name}`, submit: null, cancel: 'Cerrar', wide: true,
        body: moves.length ? `<div class="table-wrap"><table><thead><tr><th>Fecha</th><th>Movimiento</th><th>Referencia</th><th class="r">Cantidad</th></tr></thead><tbody>
          ${moves.map((m) => `<tr><td class="small">${dateTime(m.created_at)}</td><td>${label[m.kind]}</td><td class="muted small">${esc(m.ref || '')}</td>
          <td class="r num" style="color:${m.qty >= 0 ? 'var(--ok)' : 'var(--bad)'}">${m.qty > 0 ? '+' : ''}${qty(m.qty)} ${esc(p.unit)}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted">Este producto todavía no tiene movimientos. Aparecen al recibir compras, vender o ajustar.</p>',
      });
    }
  });

  function newProduct() {
    const units = c.units.length ? c.units : ['unidad'];
    modal({
      title: 'Nuevo producto', submit: 'Crear producto',
      body: `<label class="field"><span>Nombre</span><input class="input" name="name" required autofocus /></label>
        <div class="grid-2">
          <label class="field"><span>Categoría</span><input class="input" name="category" list="cats" /><datalist id="cats">${options(cats)}</datalist></label>
          <label class="field"><span>Unidad de venta</span><select class="input" name="unit">${options(units)}</select></label>
          <label class="field"><span>Costo</span><input class="input" name="cost" type="number" min="0" step="0.01" required /></label>
          <label class="field"><span>Precio de venta</span><input class="input" name="price" type="number" min="0.01" step="0.01" required /></label>
          <label class="field"><span>Existencia inicial</span><input class="input" name="stock" type="number" min="0" step="0.1" value="0" /></label>
          <label class="field"><span>Mínimo para reponer</span><input class="input" name="min_stock" type="number" min="0" step="0.1" value="5" /></label>
          ${showLots ? `<label class="field"><span>Lote</span><input class="input" name="lot" /></label>
          <label class="field"><span>Vence</span><input class="input" name="expiry" type="date" /></label>` : ''}
        </div>`,
      onSubmit: async (form) => {
        const d = formData(form);
        const p = await attempt(() => api(`${base(ctx)}/products`, { method: 'POST', body: { ...d, cost: +d.cost, price: +d.price, stock: +d.stock, min_stock: +d.min_stock } }));
        if (!p) return false;
        products = await api(`${base(ctx)}/products`); paintTop(); paint(); toast(`${p.name} creado.`);
      },
    });
  }
}

// ====================================================================
// Compras: facturas de proveedores
// ====================================================================
export async function compras(el, ctx) {
  const c = ctx.company;
  let [purchases, suppliers, products] = await Promise.all([
    api(`${base(ctx)}/purchases`), api(`${base(ctx)}/suppliers`), api(`${base(ctx)}/products`)]);
  let tab = 'facturas';
  const invNo = (p) => p.invoice_number || String(p.id).padStart(6, '0');

  const seg = segmented(ctx, [['facturas', 'Facturas'], ['proveedores', 'Proveedores']], tab, (t) => { tab = t; paint(); });
  tool(ctx, 'Registrar factura', () => newInvoice());

  async function reload() {
    [purchases, suppliers, products] = await Promise.all([
      api(`${base(ctx)}/purchases`), api(`${base(ctx)}/suppliers`), api(`${base(ctx)}/products`)]);
    paint();
  }
  const paint = () => (tab === 'facturas' ? paintInvoices() : paintSuppliers());

  function paintInvoices() {
    const month = localToday().slice(0, 7);
    const thisMonth = purchases.filter((p) => (p.invoice_date || p.created_at).slice(0, 7) === month);
    const pending = purchases.filter((p) => p.status === 'ordenada');
    el.innerHTML = `<div class="stack">
      <div class="kpis">
        <div class="kpi"><span>Compras del mes</span><b>${money(sum(thisMonth), c)}</b><small>${plural(thisMonth.length, 'factura', 'facturas')}</small></div>
        <div class="kpi ${pending.length ? 'warn' : ''}"><span>Mercancía por recibir</span><b>${int(pending.length)}</b><small>${pending.length ? `${money(sum(pending), c)} en camino` : 'Todo recibido'}</small></div>
        <div class="kpi"><span>Proveedores</span><b>${int(suppliers.length)}</b><small>registrados</small></div>
      </div>
      ${purchases.length ? `<div class="table-wrap"><table>
        <thead><tr><th>Factura</th><th>Proveedor</th><th>Productos</th><th class="r">Total</th><th>Estado</th><th></th></tr></thead>
        <tbody>${purchases.map((p) => `<tr class="clickable" data-open="${p.id}" tabindex="0">
          <td class="nowrap"><b class="num">N° ${esc(invNo(p))}</b><br><span class="muted small">${date(p.invoice_date || p.created_at, { day: 'numeric', month: 'short', year: 'numeric' })}</span></td>
          <td>${esc(p.supplier_name || 'Sin proveedor')}</td>
          <td class="small"><span>${plural(p.items.length, 'producto', 'productos')}</span><br><span class="muted">${esc(p.items.slice(0, 2).map((i) => i.name).join(', '))}${p.items.length > 2 ? '…' : ''}</span></td>
          <td class="r num"><b>${money(p.total, c)}</b></td>
          <td>${p.status === 'recibida' ? '<span class="pill ok">Recibida</span>' : '<span class="pill warn">Por recibir</span>'}</td>
          <td class="r nowrap">${p.status === 'ordenada' ? `<button class="btn small" data-receive="${p.id}">Recibir mercancía</button>` : '<span class="muted small">Ver</span>'}</td>
        </tr>`).join('')}</tbody></table></div>`
      : `<div class="empty"><h3>Aún no hay facturas de compra</h3><p class="muted">Registra la factura del proveedor y el inventario sube solo.</p></div>`}
    </div>`;
  }

  function paintSuppliers() {
    el.innerHTML = `<div class="stack">
      <div class="toolbar"><span class="muted">${plural(suppliers.length, 'proveedor', 'proveedores')}</span><button class="btn secondary small" id="new-supplier" style="margin-left:auto">${icon('plus')}Nuevo proveedor</button></div>
      <div class="table-wrap"><table><thead><tr><th>Proveedor</th><th>Teléfono</th><th>Correo</th><th class="r">Facturas</th><th class="r">Comprado</th></tr></thead>
        <tbody>${suppliers.map((s) => {
          const mine = purchases.filter((p) => p.supplier_id === s.id);
          return `<tr><td><b class="pn">${esc(s.name)}</b>${s.contact ? `<br><span class="muted small">${esc(s.contact)}</span>` : ''}</td>
            <td class="nowrap">${esc(s.phone || '')}</td><td class="small muted">${esc(s.email || '')}</td>
            <td class="r num">${mine.length}</td><td class="r num">${money(sum(mine), c)}</td></tr>`;
        }).join('')}</tbody></table></div>
    </div>`;
    el.querySelector('#new-supplier').addEventListener('click', newSupplier);
  }

  el.onclick = (e) => {
    const rec = e.target.closest('[data-receive]');
    if (rec) { e.stopPropagation(); return receive(purchases.find((x) => x.id === +rec.dataset.receive)); }
    const row = e.target.closest('[data-open]');
    if (row) showInvoice(purchases.find((x) => x.id === +row.dataset.open));
  };
  el.onkeydown = (e) => {
    const row = e.target.closest?.('[data-open]');
    if (row && e.key === 'Enter') showInvoice(purchases.find((x) => x.id === +row.dataset.open));
  };

  const invoiceDoc = (p) => `<div class="invoice">
    <div class="inv-head">
      <div><span>Proveedor</span><b>${esc(p.supplier_name || 'Sin proveedor')}</b></div>
      <div><span>N° de factura</span><b class="num">${esc(invNo(p))}</b></div>
      <div><span>Fecha</span><b>${date(p.invoice_date || p.created_at, { day: 'numeric', month: 'long', year: 'numeric' })}</b></div>
    </div>
    <div class="table-wrap"><table><thead><tr><th>Producto</th><th class="r">Cantidad</th><th class="r">Costo</th><th class="r">Importe</th></tr></thead><tbody>
      ${p.items.map((i) => `<tr><td>${esc(i.name)}</td><td class="r num">${qty(i.qty)} ${esc(i.unit)}</td><td class="r num">${money(i.cost, c)}</td><td class="r num">${money(i.qty * i.cost, c)}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="inv-total"><span>Total</span><b class="num">${money(p.total, c)}</b></div>
    ${p.status === 'recibida'
      ? `<p class="co-note ok">Mercancía recibida el ${dateTime(p.received_at)}. Las existencias ya se sumaron al inventario.</p>`
      : '<p class="co-note warn">La mercancía aún no ha llegado. Al recibirla, las existencias suben y el costo de cada producto se actualiza.</p>'}
  </div>`;

  function showInvoice(p) {
    modal({
      title: `Factura N° ${invNo(p)}`, wide: true, cancel: 'Cerrar',
      submit: p.status === 'ordenada' ? 'Recibir mercancía' : null,
      body: invoiceDoc(p),
      onSubmit: () => doReceive(p),
    });
  }

  function receive(p) {
    modal({
      title: `Recibir mercancía: factura N° ${invNo(p)}`, submit: 'Confirmar recepción',
      body: `<p class="muted">De ${esc(p.supplier_name || 'el proveedor')}. Al confirmar, estas cantidades se suman al inventario.</p>
        <ul class="plain-list">${p.items.map((i) => `<li style="display:flex;justify-content:space-between;gap:12px"><span>${esc(i.name)}</span><strong class="num" style="color:var(--ok)">+${qty(i.qty)} ${esc(i.unit)}</strong></li>`).join('')}</ul>`,
      onSubmit: () => doReceive(p),
    });
  }

  async function doReceive(p) {
    const ok = await attempt(() => api(`${base(ctx)}/purchases/${p.id}/receive`, { method: 'POST' }));
    if (!ok) return false;
    toast(`Mercancía de la factura N° ${invNo(p)} recibida. El inventario ya subió.`);
    await ctx.refreshJourney();
    await reload();
  }

  function newInvoice() {
    const prodOpts = products.map((p) => [p.id, `${p.name} (${p.unit})`]);
    const line = () => `<div class="inv-line">
      <select class="input" data-f="product_id" aria-label="Producto"><option value="">Elige un producto</option>${options(prodOpts)}</select>
      <input class="input num" data-f="qty" type="number" min="0" step="any" placeholder="0" aria-label="Cantidad" />
      <input class="input num" data-f="cost" type="number" min="0" step="0.01" placeholder="0,00" aria-label="Costo unitario" />
      <span class="r num" data-sub>—</span>
      <button type="button" class="icon-x" data-rm aria-label="Quitar producto">×</button></div>`;
    modal({
      title: 'Registrar factura de compra', submit: 'Guardar factura', wide: true,
      body: `<div class="grid-3">
          <label class="field"><span>Proveedor</span><select class="input" name="supplier_id" required>${options(suppliers.map((s) => [s.id, s.name]))}</select></label>
          <label class="field"><span>N° de factura</span><input class="input" name="invoice_number" placeholder="Ej. 004512" required autocomplete="off" /></label>
          <label class="field"><span>Fecha de la factura</span><input class="input" name="invoice_date" type="date" value="${localToday()}" required /></label>
        </div>
        <div class="inv-lines">
          <div class="inv-line head"><span>Producto</span><span>Cantidad</span><span>Costo unit.</span><span class="r">Importe</span><span></span></div>
          <div id="lines">${line()}${line()}</div>
          <button type="button" class="btn ghost small" id="add-line">${icon('plus')}Agregar producto</button>
        </div>
        <div class="inv-total"><span>Total de la factura</span><b class="num" id="inv-total">${money(0, c)}</b></div>
        <label class="check-row"><span class="switch"><input type="checkbox" name="receive" checked /><span aria-hidden="true"></span></span>
          <span><b>La mercancía ya llegó</b><small>Suma las cantidades al inventario al guardar.</small></span></label>`,
      onOpen: (dlg) => {
        const lines = dlg.querySelector('#lines');
        const recalc = () => {
          let total = 0;
          lines.querySelectorAll('.inv-line').forEach((r) => {
            const q = +r.querySelector('[data-f="qty"]').value || 0;
            const k = +r.querySelector('[data-f="cost"]').value || 0;
            r.querySelector('[data-sub]').textContent = q && k ? money(q * k, c) : '—';
            total += q * k;
          });
          dlg.querySelector('#inv-total').textContent = money(total, c);
        };
        dlg.querySelector('#add-line').addEventListener('click', () => { lines.insertAdjacentHTML('beforeend', line()); });
        lines.addEventListener('change', (e) => {
          if (e.target.dataset.f !== 'product_id') return;
          const p = products.find((x) => x.id === +e.target.value);
          const row = e.target.closest('.inv-line');
          if (p) { row.querySelector('[data-f="cost"]').value = p.cost; row.querySelector('[data-f="qty"]').value ||= Math.max(p.min_stock, 10); }
          recalc();
        });
        lines.addEventListener('input', recalc);
        lines.addEventListener('click', (e) => {
          if (!e.target.closest('[data-rm]')) return;
          if (lines.children.length > 1) e.target.closest('.inv-line').remove(); else lines.innerHTML = line();
          recalc();
        });
      },
      onSubmit: async (form) => {
        const items = [...form.querySelectorAll('#lines .inv-line')]
          .map((r) => Object.fromEntries([...r.querySelectorAll('[data-f]')].map((i) => [i.dataset.f, +i.value])))
          .filter((l) => l.product_id);
        const d = formData(form);
        const receiveNow = d.receive === 'on';
        const p = await attempt(() => api(`${base(ctx)}/purchases`, { method: 'POST', body: {
          supplier_id: +d.supplier_id, invoice_number: d.invoice_number, invoice_date: d.invoice_date, receive: receiveNow, items } }));
        if (!p) return false;
        toast(receiveNow ? `Factura N° ${invNo(p)} registrada. El inventario ya subió.` : `Factura N° ${invNo(p)} registrada. Recibe la mercancía cuando llegue.`);
        if (receiveNow) await ctx.refreshJourney();
        tab = 'facturas';
        seg.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === 'facturas'));
        await reload();
      },
    });
  }

  function newSupplier() {
    modal({
      title: 'Nuevo proveedor', submit: 'Crear proveedor',
      body: `<label class="field"><span>Nombre</span><input class="input" name="name" required autofocus /></label>
        <div class="grid-2"><label class="field"><span>Contacto</span><input class="input" name="contact" /></label>
        <label class="field"><span>Teléfono</span><input class="input" name="phone" /></label></div>
        <label class="field"><span>Correo</span><input class="input" name="email" type="email" /></label>`,
      onSubmit: async (form) => {
        const ok = await attempt(() => api(`${base(ctx)}/suppliers`, { method: 'POST', body: formData(form) }));
        if (!ok) return false;
        toast(`${ok.name} agregado.`);
        await reload();
      },
    });
  }

  paint();
}

// ====================================================================
// Vender (punto de venta)
// ====================================================================
export async function ventas(el, ctx) {
  const c = ctx.company;
  let [products, customers] = await Promise.all([api(`${base(ctx)}/products`), api(`${base(ctx)}/customers`)]);
  const cart = new Map(); // product_id -> cantidad
  const ui = { q: '', cat: '', customer: '', discount: 0, editingDiscount: false, mode: 'sale' };
  try { if (sessionStorage.getItem(POS_MODE_KEY) === 'quote' && has(ctx, 'cotizaciones')) ui.mode = 'quote'; sessionStorage.removeItem(POS_MODE_KEY); } catch { /* sin almacenamiento */ }
  const credit = has(ctx, 'credito');
  const quotes = has(ctx, 'cotizaciones');
  const cats = [...new Set(products.map((p) => p.category))];
  const byId = (id) => products.find((p) => p.id === id);

  segmented(ctx, [['sell', 'Vender'], ['history', 'Historial']], 'sell', (t) => (t === 'sell' ? paintSell() : paintHistory()));

  // ---------- Totales ----------
  function totals() {
    const sub = [...cart].reduce((t, [id, n]) => t + byId(id).price * n, 0);
    const disc = sub * ui.discount / 100;
    const tax = (sub - disc) * c.tax_rate / 100;
    return { sub, disc, tax, total: Math.round((sub - disc + tax) * 100) / 100, items: [...cart.values()].reduce((a, n) => a + n, 0) };
  }
  const needsRx = () => [...cart.keys()].some((id) => byId(id).requires_rx);

  // ---------- Pantalla de venta ----------
  function paintSell() {
    el.onclick = null;
    el.innerHTML = `
      <div class="pos2">
        <section class="catalog">
          <label class="search">${icon('search')}<input id="pq" type="search" placeholder="Buscar producto o escanear código" value="${esc(ui.q)}" aria-label="Buscar producto" autocomplete="off" /></label>
          <div class="chips" id="cats" role="group" aria-label="Categorías">
            <button class="chip" data-cat="" aria-pressed="${!ui.cat}">Todo</button>
            ${cats.map((x) => `<button class="chip" data-cat="${esc(x)}" aria-pressed="${ui.cat === x}">${esc(x)}</button>`).join('')}
          </div>
          <div class="pgrid" id="grid"></div>
        </section>
        <aside class="cart" id="cart" aria-label="Venta actual"></aside>
      </div>`;
    paintGrid(); paintCart();

    const pq = el.querySelector('#pq');
    pq.addEventListener('input', () => { ui.q = pq.value; paintGrid(); });
    pq.addEventListener('keydown', (e) => { // Enter = escanear: agrega la coincidencia exacta por código o la primera
      if (e.key !== 'Enter') return;
      const s = ui.q.trim().toLowerCase();
      const p = products.find((x) => x.sku.toLowerCase() === s) || visible()[0];
      if (p) { add(p.id); pq.value = ''; ui.q = ''; paintGrid(); }
    });
    el.querySelector('#cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      ui.cat = b.dataset.cat;
      el.querySelectorAll('#cats .chip').forEach((x) => x.setAttribute('aria-pressed', x === b));
      paintGrid();
    });
    el.querySelector('#grid').addEventListener('click', (e) => { const b = e.target.closest('[data-add]'); if (b) add(+b.dataset.add); });
    pq.focus();
  }

  const visible = () => {
    const s = ui.q.trim().toLowerCase();
    return products.filter((p) => (!ui.cat || p.category === ui.cat) && (!s || `${p.name} ${p.sku}`.toLowerCase().includes(s)));
  };

  function paintGrid() {
    const list = visible();
    el.querySelector('#grid').innerHTML = list.map((p) => {
      const inCart = cart.get(p.id);
      const low = p.stock <= p.min_stock;
      return `<button class="pcard ${inCart ? 'in' : ''}" data-add="${p.id}" ${p.stock <= 0 ? 'disabled' : ''}>
        ${inCart ? `<span class="qbadge">${qty(inCart)}</span>` : ''}
        <span class="pname">${esc(p.name)}</span>
        <span class="pmeta">${p.stock <= 0 ? '<em class="out">Agotado</em>' : low ? `<em class="low">Quedan ${qty(p.stock)}</em>` : `${qty(p.stock)} disponibles`}${p.requires_rx ? '<em class="rx">Récipe</em>' : ''}</span>
        <span class="pprice">${money(p.price, c)}<small>/ ${esc(p.unit)}</small></span>
      </button>`;
    }).join('') || '<p class="muted pgrid-empty">No hay productos con ese nombre o código.</p>';
  }

  function add(id, delta = 1) {
    const p = byId(id);
    const n = Math.round(((cart.get(id) || 0) + delta) * 10) / 10;
    if (n <= 0) cart.delete(id);
    else if (n > p.stock) { toast(`Solo quedan ${qty(p.stock)} ${p.unit} de ${p.name}.`, 'error'); return; }
    else cart.set(id, n);
    paintGrid(); paintCart();
  }

  function paintCart() {
    const t = totals();
    const box = el.querySelector('#cart');
    box.innerHTML = `
      <header>
        <div class="cart-title"><h2>${ui.mode === 'quote' ? 'Nueva cotización' : 'Venta actual'}</h2>
          ${quotes ? `<button class="linkish small" id="switch-mode">${ui.mode === 'quote' ? 'Cambiar a venta' : 'Hacer cotización'}</button>` : ''}</div>
        <select class="input ghost" id="customer" aria-label="Cliente">
          <option value="">${ui.mode === 'quote' ? 'Elige el cliente' : 'Consumidor final'}</option>${options(customers.map((x) => [x.id, x.name]), ui.customer)}
          <option value="new">+ Nuevo cliente…</option>
        </select>
      </header>
      <div class="cart-lines">${cart.size ? [...cart].map(([id, n]) => {
        const p = byId(id);
        return `<div class="cline">
          <div class="cl-info"><b>${esc(p.name)}</b><small>${money(p.price, c)} / ${esc(p.unit)}</small></div>
          <div class="stepper">
            <button data-step="-1" data-id="${id}" aria-label="${n <= 1 ? `Quitar ${esc(p.name)}` : 'Quitar uno'}" class="${n <= 1 ? 'rm' : ''}">${n <= 1 ? icon('trash') : '−'}</button>
            <input data-qty="${id}" value="${qty(n)}" inputmode="decimal" aria-label="Cantidad de ${esc(p.name)}" />
            <button data-step="1" data-id="${id}" aria-label="Agregar uno">+</button>
          </div>
          <b class="cl-total num">${money(p.price * n, c)}</b>
        </div>`;
      }).join('') : `<div class="cart-empty">${icon('ventas')}<p>Toca un producto para empezar la venta.</p></div>`}</div>
      <footer class="cart-foot">
        <div class="row"><span>Subtotal</span><span class="num">${money(t.sub, c)}</span></div>
        ${ui.editingDiscount ? `<div class="disc-pick" role="group" aria-label="Descuento">${[0, 5, 10, 15, 20].map((d) =>
            `<button class="chip" data-disc="${d}" aria-pressed="${ui.discount === d}">${d ? `${d}%` : 'Sin descuento'}</button>`).join('')}</div>`
          : ui.discount ? `<div class="row"><button class="linkish" id="edit-disc">Descuento ${ui.discount}%</button><span class="num">−${money(t.disc, c)}</span></div>`
          : (cart.size ? '<div class="row"><button class="linkish" id="edit-disc">Agregar descuento</button><span></span></div>' : '')}
        <div class="row"><span>${esc(c.tax_name)} ${c.tax_rate}%</span><span class="num">${money(t.tax, c)}</span></div>
        <div class="total"><span>Total</span><b class="num">${money(t.total, c)}</b></div>
        ${money2(t.total, c) ? `<div class="total-bs num">${money2(t.total, c)}</div>` : ''}
        ${ui.mode === 'quote'
          ? `<button class="btn big" id="quote" ${cart.size ? '' : 'disabled'}>Guardar cotización</button>`
          : `<button class="btn big" id="charge" ${cart.size ? '' : 'disabled'}>${cart.size ? `Cobrar ${money(t.total, c)}` : 'Cobrar'}</button>
             ${quotes && cart.size ? '<button class="btn ghost" id="quote">Guardar como cotización</button>' : ''}`}
      </footer>`;

    box.querySelector('#customer').addEventListener('change', (e) => {
      if (e.target.value !== 'new') { ui.customer = e.target.value; return; }
      e.target.value = ui.customer;
      newCustomer(ctx, async (x) => {
        customers = await api(`${base(ctx)}/customers`);
        ui.customer = String(x.id); paintCart();
      });
    });
    box.querySelector('#switch-mode')?.addEventListener('click', () => { ui.mode = ui.mode === 'quote' ? 'sale' : 'quote'; paintCart(); });
    box.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => add(+b.dataset.id, +b.dataset.step)));
    box.querySelectorAll('[data-qty]').forEach((inp) => inp.addEventListener('change', () => {
      const id = +inp.dataset.qty;
      const v = parseFloat(inp.value.replace(',', '.'));
      add(id, (Number.isFinite(v) ? v : 0) - (cart.get(id) || 0));
    }));
    box.querySelector('#edit-disc')?.addEventListener('click', () => { ui.editingDiscount = true; paintCart(); });
    box.querySelectorAll('[data-disc]').forEach((b) => b.addEventListener('click', () => { ui.discount = +b.dataset.disc; ui.editingDiscount = false; paintCart(); }));
    box.querySelector('#charge')?.addEventListener('click', checkout);
    box.querySelector('#quote')?.addEventListener('click', saveQuote);
  }

  function body(extra = {}) {
    return {
      customer_id: +ui.customer || null, discount_pct: ui.discount,
      items: [...cart].map(([product_id, n]) => ({ product_id, qty: n })), ...extra,
    };
  }

  function resetSale() {
    cart.clear(); ui.discount = 0; ui.customer = ''; ui.editingDiscount = false;
  }

  async function saveQuote() {
    const q = await attempt(() => api(`${base(ctx)}/sales`, { method: 'POST', body: body({ kind: 'cotizacion' }) }));
    if (!q) return;
    toast(`Cotización #${q.id} guardada${q.customer_name ? ` para ${q.customer_name}` : ''}.`);
    const wasQuote = ui.mode === 'quote';
    resetSale();
    if (wasQuote) { ctx.go('cotizaciones'); return; }
    paintGrid(); paintCart();
  }

  // ---------- Cobro ----------
  function checkout() {
    const t = totals();
    const methods = c.payment_methods.filter((m) => m !== 'Crédito');
    if (credit) methods.push('A crédito');
    const customer = customers.find((x) => x.id === +ui.customer);
    const st = { method: methods[0], received: '', rx: '' };

    const dlg = document.createElement('dialog');
    dlg.className = 'modal checkout';
    document.body.append(dlg);
    dlg.addEventListener('close', () => dlg.remove());

    const change = () => Math.max(0, (parseFloat(String(st.received).replace(',', '.')) || 0) - t.total);
    const canConfirm = () => (st.method !== 'A crédito' || customer) && (!needsRx() || st.rx.trim())
      && (st.method !== 'Efectivo' || !st.received || parseFloat(String(st.received).replace(',', '.')) >= t.total);

    function paint() {
      dlg.innerHTML = `
        <div class="co-head">
          <button class="close" data-close aria-label="Cerrar">×</button>
          <span>Total a cobrar</span>
          <b class="num">${money(t.total, c)}</b>
          ${money2(t.total, c) ? `<span class="num">${money2(t.total, c)}</span>` : ''}
        </div>
        <div class="co-body">
          <div class="field"><span>¿Cómo paga?</span>
            <div class="pay-methods">${methods.map((m) => `<button class="pay" data-method="${esc(m)}" aria-pressed="${st.method === m}">${esc(m)}</button>`).join('')}</div>
          </div>
          ${st.method === 'Efectivo' ? `
            <div class="field"><span>Recibido</span>
              <div class="cash-row">
                <input class="input num" id="received" inputmode="decimal" placeholder="${dec(t.total)}" value="${esc(st.received)}" />
                ${[...new Set([Math.ceil(t.total), Math.ceil(t.total / 5) * 5, Math.ceil(t.total / 10) * 10, 20, 50, 100])].filter((v) => v >= t.total).slice(0, 4)
                  .map((v) => `<button class="chip" data-cash="${v}">${money(v, c).replace(/,00$/, '')}</button>`).join('')}
              </div>
            </div>
            <div class="change ${change() > 0 ? 'on' : ''}"><span>Vuelto</span><b class="num" id="change">${money(change(), c)}</b></div>` : ''}
          ${st.method === 'A crédito' ? (customer
            ? `<p class="co-note">Queda a cuenta de <strong>${esc(customer.name)}</strong> con ${c.alert_overdue_days} días para pagar.${customer.credit_limit ? ` Límite: ${money(customer.credit_limit, c)}, debe ${money(customer.balance, c)}.` : ''}</p>`
            : '<p class="co-note warn">Para vender a crédito, cierra este paso y elige el cliente en la venta.</p>') : ''}
          ${needsRx() ? `<label class="field"><span>Número de récipe</span><input class="input" id="rx" value="${esc(st.rx)}" placeholder="Obligatorio para medicamentos con receta" /></label>` : ''}
        </div>
        <div class="co-foot">
          <button class="btn secondary" data-close>Volver</button>
          <button class="btn big" id="confirm" ${canConfirm() ? '' : 'disabled'}>${st.method === 'A crédito' ? 'Confirmar venta a crédito' : 'Confirmar pago'}</button>
        </div>`;

      dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => dlg.close()));
      dlg.querySelectorAll('[data-method]').forEach((b) => b.addEventListener('click', () => { st.method = b.dataset.method; paint(); }));
      dlg.querySelectorAll('[data-cash]').forEach((b) => b.addEventListener('click', () => { st.received = b.dataset.cash; paint(); }));
      const rec = dlg.querySelector('#received');
      rec?.addEventListener('input', () => {
        st.received = rec.value;
        dlg.querySelector('#change').textContent = money(change(), c);
        dlg.querySelector('.change').classList.toggle('on', change() > 0);
        dlg.querySelector('#confirm').disabled = !canConfirm();
      });
      const rx = dlg.querySelector('#rx');
      rx?.addEventListener('input', () => { st.rx = rx.value; dlg.querySelector('#confirm').disabled = !canConfirm(); });
      dlg.querySelector('#confirm').addEventListener('click', confirm);
    }

    async function confirm() {
      const btn = dlg.querySelector('#confirm');
      btn.disabled = true; btn.textContent = 'Registrando…';
      const onCredit = st.method === 'A crédito';
      const sale = await attempt(() => api(`${base(ctx)}/sales`, {
        method: 'POST',
        body: body({ kind: 'venta', on_credit: onCredit, payment_method: onCredit ? null : st.method, rx_reference: st.rx || null }),
      }));
      if (!sale) { btn.disabled = false; btn.textContent = 'Confirmar pago'; return; }
      const vuelto = st.method === 'Efectivo' ? change() : 0;
      dlg.innerHTML = `
        <div class="co-success">
          <span class="check-circle" aria-hidden="true">✓</span>
          <h2>Venta completada</h2>
          <p class="muted">Venta #${sale.id} por <strong>${money(sale.total, c)}</strong>${onCredit ? `, a crédito de ${esc(sale.customer_name || '')}` : `, pagada con ${esc(sale.payment_method)}`}.</p>
          ${vuelto > 0 ? `<p class="change on"><span>Vuelto</span><b class="num">${money(vuelto, c)}</b></p>` : ''}
          <div class="co-actions">
            <button class="btn secondary" id="see">Ver comprobante</button>
            <button class="btn" id="again" autofocus>Nueva venta</button>
          </div>
        </div>`;
      dlg.querySelector('#see').addEventListener('click', () => { dlg.close(); showReceipt(sale, c); });
      dlg.querySelector('#again').addEventListener('click', () => dlg.close());
      resetSale();
      [products, customers] = await Promise.all([api(`${base(ctx)}/products`), api(`${base(ctx)}/customers`)]);
      paintGrid(); paintCart();
      ctx.refreshJourney();
    }

    paint();
    dlg.showModal();
  }

  // ---------- Historial ----------
  async function paintHistory() {
    el.innerHTML = '<p class="loading">Cargando…</p>';
    const list = await api(`${base(ctx)}/sales`);
    el.innerHTML = `<div class="table-wrap"><table><thead><tr><th>Venta</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th>Pago</th><th class="r">Total</th><th>Estado</th><th></th></tr></thead>
      <tbody>${list.slice(0, 25).map((s) => `<tr>
        <td class="num">#${s.id}</td><td class="small nowrap">${dateTime(s.created_at)}</td><td>${esc(s.customer_name || 'Consumidor final')}</td>
        <td class="small muted">${s.items.map((i) => esc(i.name)).join(', ')}</td><td class="small">${esc(s.payment_method || '')}</td>
        <td class="r num">${money(s.total, c)}</td>
        <td>${s.status === 'devuelta' ? '<span class="pill bad">Devuelta</span>' : s.total - s.paid_amount > 0.004 ? '<span class="pill warn">Por cobrar</span>' : '<span class="pill ok">Pagada</span>'}</td>
        <td class="r nowrap"><button class="btn ghost small" data-receipt="${s.id}">Comprobante</button>${s.status === 'confirmada' ? `<button class="btn ghost small" data-return="${s.id}">Devolver</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`;
    el.onclick = async (e) => {
      const r = e.target.closest('[data-receipt]');
      const d = e.target.closest('[data-return]');
      if (r) showReceipt(await api(`${base(ctx)}/sales/${r.dataset.receipt}`), c);
      if (d) modal({
        title: `Devolver venta #${d.dataset.return}`, submit: 'Registrar devolución',
        body: '<p>Los productos vuelven al inventario y, si la venta estaba pagada, se registra el reembolso.</p>',
        onSubmit: async () => {
          const ok = await attempt(() => api(`${base(ctx)}/sales/${d.dataset.return}/return`, { method: 'POST' }));
          if (!ok) return false;
          toast('Devolución registrada. Los productos volvieron al inventario.');
          products = await api(`${base(ctx)}/products`);
          paintHistory();
        },
      });
    };
  }

  el.onclick = null;
  paintSell();
}

export function showReceipt(s, company) {
  const c = s.exchange_rate ? { ...company, exchange_rate: s.exchange_rate } : company; // tasa congelada al momento de la venta
  const pending = s.total - s.paid_amount;
  modal({
    title: s.kind === 'cotizacion' ? `Cotización #${s.id}` : `${c.receipt_format} #${s.id}`, submit: null, cancel: 'Cerrar',
    body: `<div class="receipt">
      <div class="head"><b>${esc(c.name)}</b><span class="muted small">${esc(c.city || '')}${c.city ? ', ' : ''}${esc(c.country)}. ${dateTime(s.created_at)}</span>
        <br><span class="small">Cliente: ${esc(s.customer_name || 'Consumidor final')}</span>${s.rx_reference ? `<br><span class="small">Récipe: ${esc(s.rx_reference)}</span>` : ''}</div>
      <table><thead><tr><th>Producto</th><th class="r">Cant.</th><th class="r">Precio</th><th class="r">Importe</th></tr></thead><tbody>
        ${s.items.map((i) => `<tr><td>${esc(i.name)}${i.lot ? `<br><span class="muted small">Lote ${esc(i.lot)}</span>` : ''}</td><td class="r num">${qty(i.qty)} ${esc(i.unit)}</td><td class="r num">${money(i.price, c)}</td><td class="r num">${money(i.qty * i.price, c)}</td></tr>`).join('')}
      </tbody></table>
      <div class="ticket-totals" style="padding:0">
        <div><span class="muted">Subtotal</span><span>${money(s.subtotal, c)}</span></div>
        ${s.discount ? `<div><span class="muted">Descuento</span><span>−${money(s.discount, c)}</span></div>` : ''}
        <div><span class="muted">${esc(c.tax_name)} ${c.tax_rate}%</span><span>${money(s.tax, c)}</span></div>
        <div class="grand"><span>Total</span><span>${money(s.total, c)}</span></div>
        ${money2(s.total, c) ? `<div><span class="muted">Equivale a (tasa ${dec(c.exchange_rate)})</span><span>${money2(s.total, c)}</span></div>` : ''}
      </div>
      ${s.kind === 'venta' ? (s.on_credit && pending > 0.004
        ? `<p class="pill warn" style="justify-self:start">A crédito: ${money(pending, c)} por cobrar${s.due_date ? `, vence el ${date(s.due_date)}` : ''}</p>`
        : `<p class="pill ok" style="justify-self:start">Pagado con ${esc(s.payment_method || '')}</p>`) : '<p class="muted small">Cotización válida por 7 días. No reserva existencias.</p>'}
      <p class="muted small">El formato del comprobante (${esc(c.receipt_format.toLowerCase())}) se configura según el país y el cliente.</p>
    </div>`,
  });
}

// ====================================================================
// Cotizaciones
// ====================================================================
const QUOTE_DAYS = 7;
export const POS_MODE_KEY = 'koda-pos-mode';

export async function cotizaciones(el, ctx) {
  const c = ctx.company;
  const list = await api(`${base(ctx)}/sales?kind=cotizacion`);
  tool(ctx, 'Nueva cotización', () => { try { sessionStorage.setItem(POS_MODE_KEY, 'quote'); } catch { /* sin almacenamiento */ } ctx.go('ventas'); });

  const daysLeft = (s) => QUOTE_DAYS - Math.floor((Date.now() - new Date(s.created_at.replace(' ', 'T'))) / 864e5);
  const open = list.filter((s) => s.status === 'cotizada');
  const won = list.filter((s) => s.status === 'convertida');

  el.innerHTML = `<div class="stack">
    <div class="kpis">
      <div class="kpi accent"><span>Cotizaciones abiertas</span><b>${int(open.length)}</b><small>${money(sum(open), c)} en presupuestos</small></div>
      <div class="kpi"><span>Convertidas en venta</span><b>${int(won.length)}</b><small>${money(sum(won), c)} vendidos</small></div>
      <div class="kpi"><span>Tasa de cierre</span><b>${pct(list.length ? (won.length / list.length) * 100 : 0)}</b><small>de ${plural(list.length, 'cotización', 'cotizaciones')}</small></div>
    </div>
    ${list.length ? `<div class="table-wrap"><table>
      <thead><tr><th>Cotización</th><th>Cliente</th><th>Productos</th><th class="r">Total</th><th>Estado</th><th></th></tr></thead>
      <tbody>${list.map((s) => {
        const left = daysLeft(s);
        const state = s.status === 'convertida' ? '<span class="pill ok">Convertida en venta</span>'
          : left < 0 ? '<span class="pill bad">Vencida</span>'
          : `<span class="pill info">Abierta</span><br><span class="muted small">${left === 0 ? 'Vence hoy' : `Vence en ${plural(left, 'día', 'días')}`}</span>`;
        return `<tr>
          <td class="nowrap"><b class="num">#${s.id}</b><br><span class="muted small">${date(s.created_at)}</span></td>
          <td>${esc(s.customer_name || 'Sin cliente')}</td>
          <td class="small muted">${s.items.map((i) => `${qty(i.qty)} ${esc(i.unit)} ${esc(i.name)}`).join(', ')}</td>
          <td class="r num"><b>${money(s.total, c)}</b></td>
          <td>${state}</td>
          <td class="r nowrap"><button class="btn ghost small" data-view="${s.id}">Ver</button>${s.status === 'cotizada' ? ` <button class="btn small" data-convert="${s.id}">Convertir en venta</button>` : ''}</td></tr>`;
      }).join('')}
      </tbody></table></div>`
    : `<div class="empty"><h3>No hay cotizaciones todavía</h3><p class="muted">Arma el presupuesto como si fuera una venta y guárdalo. Cuando el cliente acepte, se convierte en venta con un clic.</p></div>`}
  </div>`;

  el.onclick = async (e) => {
    const v = e.target.closest('[data-view]');
    const cv = e.target.closest('[data-convert]');
    if (v) showReceipt(await api(`${base(ctx)}/sales/${v.dataset.view}`), c);
    if (cv) {
      const q = list.find((x) => x.id === +cv.dataset.convert);
      const methods = c.payment_methods.filter((m) => m !== 'Crédito');
      if (has(ctx, 'credito') && q.customer_id) methods.push('A crédito');
      let method = methods[0];
      modal({
        title: `Convertir cotización #${q.id} en venta`, submit: 'Confirmar venta',
        body: `<p>Venta por <strong>${money(q.total, c)}</strong>${q.customer_name ? ` a ${esc(q.customer_name)}` : ''}. Las existencias se descuentan al confirmar.</p>
          <div class="field"><span>¿Cómo paga?</span><div class="pay-methods" id="pm">${methods.map((m, i) => `<button type="button" class="pay" data-m="${esc(m)}" aria-pressed="${i === 0}">${esc(m)}</button>`).join('')}</div></div>`,
        onOpen: (dlg) => dlg.querySelector('#pm').addEventListener('click', (ev) => {
          const b = ev.target.closest('[data-m]');
          if (!b) return;
          method = b.dataset.m;
          dlg.querySelectorAll('#pm .pay').forEach((x) => x.setAttribute('aria-pressed', x === b));
        }),
        onSubmit: async () => {
          const credit = method === 'A crédito';
          const sale = await attempt(() => api(`${base(ctx)}/sales/${q.id}/convert`, { method: 'POST', body: { payment_method: credit ? null : method, on_credit: credit } }));
          if (!sale) return false;
          toast(`Cotización #${q.id} convertida en la venta #${sale.id}.`);
          showReceipt(sale, c);
          await ctx.refreshJourney();
          ctx.tools.innerHTML = ''; await cotizaciones(el, ctx);
        },
      });
    }
  };
}

// ====================================================================
// Cuentas por cobrar
// ====================================================================
export async function credito(el, ctx) {
  const c = ctx.company;
  const methods = c.payment_methods.filter((m) => m !== 'Crédito');
  let list = []; let payments = [];
  const load = async () => { [list, payments] = await Promise.all([api(`${base(ctx)}/receivables`), api(`${base(ctx)}/credit-payments`)]); };
  await load();
  tool(ctx, 'Registrar abono', () => payModal());

  /** Agrupa las ventas pendientes por cliente: así se cobra como se cobra en la vida real. */
  function debtors() {
    const today = localToday();
    const map = new Map();
    list.forEach((r) => {
      const d = map.get(r.customer_id) || { id: r.customer_id, name: r.customer_name, is_contractor: r.is_contractor, credit_limit: r.credit_limit, invoices: [], balance: 0, overdue: 0, overdueAmt: 0 };
      d.invoices.push(r);
      d.balance += r.pending;
      if (r.due_date && r.due_date < today) { d.overdue += 1; d.overdueAmt += r.pending; }
      map.set(r.customer_id, d);
    });
    return [...map.values()].map((d) => ({ ...d, nextDue: d.invoices.map((i) => i.due_date).filter(Boolean).sort()[0] }))
      .sort((a, b) => b.overdueAmt - a.overdueAmt || b.balance - a.balance);
  }

  function paint() {
    const ds = debtors();
    const today = localToday();
    const month = today.slice(0, 7);
    const monthPays = payments.filter((p) => p.created_at.slice(0, 7) === month);
    const overdueAmt = sum(ds, (d) => d.overdueAmt);
    const overdueCount = sum(ds, (d) => d.overdue);
    el.innerHTML = `<div class="stack">
      <div class="kpis">
        <div class="kpi accent"><span>Total por cobrar</span><b>${money(sum(ds, (d) => d.balance), c)}</b><small>${plural(ds.length, 'cliente', 'clientes')}, ${plural(list.length, 'venta', 'ventas')} a crédito</small></div>
        <div class="kpi ${overdueAmt ? 'bad' : ''}"><span>Vencido</span><b>${money(overdueAmt, c)}</b><small>${overdueCount ? plural(overdueCount, 'venta vencida', 'ventas vencidas') : 'Nada vencido'}</small></div>
        <div class="kpi"><span>Cobrado este mes</span><b>${money(sum(monthPays, (p) => p.amount), c)}</b><small>${plural(monthPays.length, 'abono', 'abonos')}</small></div>
      </div>
      ${ds.length ? `<section><h3 class="sec-title">Quién debe</h3><div class="debtors">${ds.map((d) => {
        const used = d.credit_limit ? Math.min(100, (d.balance / d.credit_limit) * 100) : 0;
        return `<article class="debtor ${d.overdue ? 'late' : ''}">
          <div class="d-main">
            <span class="avatar">${esc(initials(d.name))}</span>
            <div class="d-info">
              <span class="d-name"><b>${esc(d.name)}</b>${d.is_contractor ? ' <span class="pill info">Contratista</span>' : ''}</span>
              <small>${plural(d.invoices.length, 'venta pendiente', 'ventas pendientes')} · ${d.overdue
                ? `<span class="t-bad">${plural(d.overdue, 'vencida', 'vencidas')}</span>`
                : `próximo vencimiento ${date(d.nextDue)}`}</small>
              ${d.credit_limit ? `<span class="usage"><i class="${used > 85 ? 'out' : used > 60 ? 'low' : ''}" style="width:${Math.max(3, used)}%"></i></span>
                <small>Usa ${money(d.balance, c)} de ${money(d.credit_limit, c)} de crédito</small>` : ''}
            </div>
            <div class="d-side"><span>Debe</span><b class="num">${money(d.balance, c)}</b>
              <button class="btn small" data-pay="${d.id}">Registrar abono</button></div>
          </div>
          <details><summary>Ver ${plural(d.invoices.length, 'venta', 'ventas')}</summary>
            <table><thead><tr><th>Venta</th><th>Fecha</th><th>Vence</th><th class="r">Total</th><th class="r">Pendiente</th></tr></thead><tbody>
            ${d.invoices.map((r) => `<tr><td class="num">#${r.id}</td><td class="small">${date(r.created_at)}</td>
              <td>${r.due_date < today ? `<span class="pill bad">Vencida ${date(r.due_date)}</span>` : `<span class="pill">${date(r.due_date)}</span>`}</td>
              <td class="r num">${money(r.total, c)}</td><td class="r num"><b>${money(r.pending, c)}</b></td></tr>`).join('')}
            </tbody></table></details>
        </article>`;
      }).join('')}</div></section>`
      : `<div class="empty"><h3>Nadie debe nada</h3><p class="muted">Cuando vendas a crédito desde Vender, el cliente aparece aquí con su saldo.</p><a class="btn" href="#/e/${c.id}/ventas">Ir a vender</a></div>`}
      ${payments.length ? `<section><h3 class="sec-title">Últimos abonos</h3><div class="table-wrap"><table>
        <thead><tr><th>Fecha</th><th>Cliente</th><th>Venta</th><th>Medio</th><th class="r">Monto</th></tr></thead>
        <tbody>${payments.slice(0, 8).map((p) => `<tr><td class="small nowrap">${dateTime(p.created_at)}</td><td>${esc(p.customer_name)}</td>
          <td class="num muted">#${p.sale_id}</td><td class="small">${esc(p.method)}</td><td class="r num" style="color:var(--ok)">+${money(p.amount, c)}</td></tr>`).join('')}</tbody>
      </table></div></section>` : ''}
    </div>`;
  }

  el.onclick = (e) => {
    const b = e.target.closest('[data-pay]');
    if (b) payModal(+b.dataset.pay);
  };

  function payModal(customerId) {
    const ds = debtors();
    if (!ds.length) { toast('Nadie tiene saldo pendiente.', 'error'); return; }
    const st = { cid: customerId || ds[0].id, method: methods[0] };
    const who = () => ds.find((d) => d.id === +st.cid);
    modal({
      title: 'Registrar abono', submit: 'Registrar abono',
      body: `<label class="field"><span>Cliente</span><select class="input" name="cid">${options(ds.map((d) => [d.id, d.name]), st.cid)}</select></label>
        <div class="owed"><span>Debe</span><b class="num" id="owed"></b></div>
        <div class="field"><span>Monto que paga</span>
          <div class="cash-row"><input class="input num" name="amount" id="amt" type="number" min="0.01" step="0.01" required inputmode="decimal" />
            <button type="button" class="chip" data-all>Todo</button><button type="button" class="chip" data-half>La mitad</button></div></div>
        <div class="field"><span>¿Cómo paga?</span><div class="pay-methods" id="pm">${methods.map((m) => `<button type="button" class="pay" data-m="${esc(m)}" aria-pressed="${m === st.method}">${esc(m)}</button>`).join('')}</div></div>
        <div class="apply" id="apply"></div>`,
      onOpen: (dlg) => {
        const amt = dlg.querySelector('#amt');
        const paintOwed = () => {
          const d = who();
          dlg.querySelector('#owed').textContent = money(d.balance, c);
          amt.max = d.balance.toFixed(2);
          let left = +amt.value || 0;
          const rows = [];
          for (const r of [...d.invoices].sort((a, b) => (a.due_date || '').localeCompare(b.due_date || '') || a.id - b.id)) {
            if (left <= 0) break;
            const v = Math.min(left, r.pending);
            rows.push(`<li><span>Venta #${r.id}</span><span class="num">${money(v, c)}</span><span class="${v >= r.pending - 0.004 ? 't-ok' : 'muted'}">${v >= r.pending - 0.004 ? 'Queda pagada' : `Quedan ${money(r.pending - v, c)}`}</span></li>`);
            left -= v;
          }
          dlg.querySelector('#apply').innerHTML = rows.length ? `<span>Se aplica a las ventas más antiguas primero</span><ul>${rows.join('')}</ul>` : '';
        };
        amt.value = who().balance.toFixed(2);
        paintOwed();
        dlg.querySelector('[name="cid"]').addEventListener('change', (e) => { st.cid = +e.target.value; amt.value = who().balance.toFixed(2); paintOwed(); });
        amt.addEventListener('input', paintOwed);
        dlg.querySelector('[data-all]').addEventListener('click', () => { amt.value = who().balance.toFixed(2); paintOwed(); });
        dlg.querySelector('[data-half]').addEventListener('click', () => { amt.value = (Math.round(who().balance * 50) / 100).toFixed(2); paintOwed(); });
        dlg.querySelector('#pm').addEventListener('click', (e) => {
          const b = e.target.closest('[data-m]');
          if (!b) return;
          st.method = b.dataset.m;
          dlg.querySelectorAll('#pm .pay').forEach((x) => x.setAttribute('aria-pressed', x === b));
        });
        amt.focus(); amt.select();
      },
      onSubmit: async (form) => {
        const d = who();
        const r = await attempt(() => api(`${base(ctx)}/customers/${d.id}/payments`, { method: 'POST', body: { amount: +formData(form).amount, method: st.method } }));
        if (!r) return false;
        toast(r.balance > 0.004 ? `Abono de ${money(r.paid, c)} registrado. ${d.name} ahora debe ${money(r.balance, c)}.` : `Abono de ${money(r.paid, c)} registrado. ${d.name} quedó al día.`);
        await ctx.refreshJourney();
        await load(); paint();
      },
    });
  }

  paint();
}

// ====================================================================
// Clientes
// ====================================================================
export async function clientes(el, ctx) {
  const c = ctx.company;
  let list = await api(`${base(ctx)}/customers`);
  const credit = has(ctx, 'credito');
  let q = '';
  tool(ctx, 'Nuevo cliente', () => newCustomer(ctx, async () => { list = await api(`${base(ctx)}/customers`); paint(); }));

  el.innerHTML = `<div class="stack">
    <div class="toolbar">
      <label class="search sm">${icon('search')}<input id="q" type="search" placeholder="Buscar por nombre o teléfono" aria-label="Buscar cliente" autocomplete="off" /></label>
      <span class="muted small" id="count" style="margin-left:auto"></span>
    </div>
    <div class="table-wrap"><table>
      <thead><tr><th>Cliente</th><th>Teléfono</th><th>Lista de precio</th><th class="r">Compras</th><th class="r">Total comprado</th>${credit ? '<th class="r">Debe</th>' : ''}<th>Última compra</th></tr></thead>
      <tbody id="rows"></tbody></table></div>
    <p class="note">Toca un cliente para ver su historial y editar sus datos.</p>
  </div>`;

  function paint() {
    const s = q.trim().toLowerCase();
    const rows = list.filter((x) => !s || `${x.name} ${x.phone || ''}`.toLowerCase().includes(s));
    el.querySelector('#count').textContent = `${rows.length} de ${plural(list.length, 'cliente', 'clientes')}`;
    el.querySelector('#rows').innerHTML = rows.map((x) => `<tr class="clickable" data-id="${x.id}" tabindex="0">
      <td><div class="who-cell"><span class="avatar sm">${esc(initials(x.name))}</span><div><b class="pn">${esc(x.name)}</b>${x.is_contractor ? ' <span class="pill info">Contratista</span>' : ''}${x.notes ? `<br><span class="muted small">${esc(x.notes)}</span>` : ''}</div></div></td>
      <td class="nowrap">${esc(x.phone || '')}</td><td>${esc(x.price_list)}</td><td class="r num">${x.purchases}</td><td class="r num">${money(x.spent, c)}</td>
      ${credit ? `<td class="r num">${x.balance > 0.004 ? `<b style="color:var(--orange-ink)">${money(x.balance, c)}</b>` : '<span class="muted">—</span>'}</td>` : ''}
      <td class="small">${x.last_purchase ? date(x.last_purchase) : '<span class="muted">Sin compras</span>'}</td></tr>`).join('')
      || `<tr><td colspan="7" class="muted" style="text-align:center;padding:32px">Ningún cliente coincide.</td></tr>`;
  }
  paint();
  el.querySelector('#q').addEventListener('input', (e) => { q = e.target.value; paint(); });
  el.querySelector('#rows').addEventListener('click', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) open(tr.dataset.id); });
  el.querySelector('#rows').addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr && e.key === 'Enter') open(tr.dataset.id); });

  async function open(id) {
    const x = await api(`${base(ctx)}/customers/${id}`);
    modal({
      title: x.name, wide: true, submit: 'Guardar cambios',
      body: `<div class="kpis mini">
          <div class="kpi"><span>Compras</span><b>${x.purchases}</b></div>
          <div class="kpi"><span>Total comprado</span><b>${money(x.spent, c)}</b></div>
          ${credit ? `<div class="kpi ${x.balance > 0.004 ? 'warn' : ''}"><span>Debe</span><b>${money(x.balance, c)}</b></div>` : ''}
        </div>
        <div class="grid-2">
          <label class="field"><span>Teléfono</span><input class="input" name="phone" value="${esc(x.phone || '')}" /></label>
          <label class="field"><span>Lista de precio</span><select class="input" name="price_list">${options(c.price_lists, x.price_list)}</select></label>
          ${credit ? `<label class="field"><span>Límite de crédito</span><input class="input" name="credit_limit" type="number" min="0" step="1" value="${x.credit_limit}" /></label>
          <label class="check" style="align-self:end;min-height:40px"><input type="checkbox" name="is_contractor" ${x.is_contractor ? 'checked' : ''} /> Contratista</label>` : ''}
        </div>
        <label class="field"><span>Notas</span><textarea class="input" name="notes">${esc(x.notes || '')}</textarea></label>
        <h3>Historial</h3>
        ${x.history.length ? `<div class="table-wrap"><table><thead><tr><th>#</th><th>Fecha</th><th>Productos</th><th class="r">Total</th></tr></thead><tbody>
          ${x.history.map((h) => `<tr><td class="num">${h.kind === 'cotizacion' ? 'Cot. ' : ''}#${h.id}</td><td class="small nowrap">${date(h.created_at)}</td><td class="small muted">${esc(h.products || '')}</td><td class="r num">${money(h.total, c)}</td></tr>`).join('')}
          </tbody></table></div>` : '<p class="muted">Este cliente todavía no tiene compras.</p>'}`,
      onSubmit: async (form) => {
        const d = formData(form);
        const ok = await attempt(() => api(`${base(ctx)}/customers/${id}`, { method: 'PUT', body: { ...x, ...d, credit_limit: +(d.credit_limit ?? x.credit_limit), is_contractor: credit ? d.is_contractor === 'on' : x.is_contractor } }));
        if (!ok) return false;
        toast('Cliente actualizado.');
        list = await api(`${base(ctx)}/customers`); paint();
      },
    });
  }
}

/** Alta rápida de cliente: la usan Clientes y el punto de venta. */
export function newCustomer(ctx, onCreated, { onCancel } = {}) {
  const c = ctx.company;
  const credit = has(ctx, 'credito');
  let created = false;
  const dlg = modal({
    title: 'Nuevo cliente', submit: 'Crear cliente',
    body: `<label class="field"><span>Nombre o razón social</span><input class="input" name="name" required autofocus autocomplete="off" /></label>
      <div class="grid-2"><label class="field"><span>Teléfono</span><input class="input" name="phone" inputmode="tel" /></label>
      <label class="field"><span>Correo <i class="muted">(opcional)</i></span><input class="input" name="email" type="email" /></label>
      ${c.price_lists.length > 1 ? `<label class="field"><span>Lista de precio</span><select class="input" name="price_list">${options(c.price_lists)}</select></label>` : ''}
      ${credit ? '<label class="field"><span>Límite de crédito</span><input class="input" name="credit_limit" type="number" min="0" value="0" /></label>' : ''}</div>
      <label class="field"><span>Notas <i class="muted">(opcional)</i></span><textarea class="input" name="notes" rows="2"></textarea></label>`,
    onSubmit: async (form) => {
      const x = await attempt(() => api(`${base(ctx)}/customers`, { method: 'POST', body: formData(form) }));
      if (!x) return false;
      created = true;
      toast(`${x.name} agregado.`);
      await onCreated?.(x);
    },
  });
  dlg.addEventListener('close', () => { if (!created) onCancel?.(); });
}

// ====================================================================
// Reportes
// ====================================================================
export async function reportes(el, ctx) {
  const c = ctx.company;
  await api(`${base(ctx)}/progress/report`, { method: 'POST' });
  const r = await api(`${base(ctx)}/report`);
  ctx.refreshJourney();
  tool(ctx, 'Imprimir', () => window.print(), { secondary: true, iconName: 'print' });

  el.innerHTML = `<div style="display:grid;gap:22px">
    <div class="kpis">
      <div class="kpi accent"><span>Ventas de hoy</span><b>${money(r.today.total, c)}</b><small>${plural(r.today.count, 'venta', 'ventas')}${money2(r.today.total, c) ? `, ${money2(r.today.total, c)}` : ''}</small></div>
      <div class="kpi"><span>Últimos 14 días</span><b>${money(r.period.total, c)}</b><small>Ticket promedio ${money(r.period.count ? r.period.total / r.period.count : 0, c)}</small></div>
      <div class="kpi"><span>Existencias bajas</span><b>${r.low_stock.length}</b><small>productos por reponer</small></div>
      <div class="kpi"><span>Inventario a costo</span><b>${money(r.inventory_value.cost, c)}</b><small>${money(r.inventory_value.retail, c)} a precio de venta</small></div>
    </div>
    <div class="panel"><h3>Ventas por día, últimos 14 días</h3>${dailyBars(r.series, c)}</div>
    <div class="two-col">
      <div class="panel"><h3>Margen bruto</h3>
        <div class="margin-ring">${ring(r.margin.pct)}<div>
          <p><span class="muted">Vendido</span> <strong class="num">${money(r.margin.revenue, c)}</strong></p>
          <p><span class="muted">Costo de lo vendido</span> <strong class="num">${money(r.margin.cost, c)}</strong></p>
          <p><span class="muted">Ganancia bruta</span> <strong class="num">${money(r.margin.profit, c)}</strong></p></div></div>
        <p class="note">Antes de impuestos, a costo de la última compra.</p></div>
      <div class="panel"><h3>Cobros por medio de pago</h3>${r.by_method.length ? hbars(r.by_method, { label: (x) => x.method, value: (x) => Math.max(0, x.total), format: (x) => money(x.total, c) }) : '<p class="muted">Sin cobros.</p>'}</div>
    </div>
    <div class="two-col">
      <div class="panel"><h3>Productos más vendidos</h3>${r.top.length ? hbars(r.top, { label: (x) => x.name, value: (x) => x.revenue, format: (x) => `${money(x.revenue, c)}` }) : '<p class="muted">Sin ventas.</p>'}</div>
      <div class="panel"><h3>Existencias bajas</h3>${r.low_stock.length ? `<ul class="plain-list">${r.low_stock.map((p) => `<li style="display:flex;justify-content:space-between;gap:12px"><span>${esc(p.name)}</span><span class="num nowrap">${qty(p.stock)} <span class="muted small">de ${qty(p.min_stock)} ${esc(p.unit)}</span></span></li>`).join('')}</ul>` : '<p class="muted">Todo por encima del mínimo.</p>'}</div>
    </div>
    ${r.expiring.length ? `<div class="panel"><h3>Por vencer en ${c.alert_expiry_days} días</h3><ul class="plain-list">${r.expiring.map((p) => `<li style="display:flex;justify-content:space-between;gap:12px"><span>${esc(p.name)} <span class="muted small">lote ${esc(p.lot)}</span></span>${expiryPill(p, c)}</li>`).join('')}</ul></div>` : ''}
  </div>`;
}

// ====================================================================
// Usuarios y permisos
// ====================================================================
export async function usuarios(el, ctx) {
  const c = ctx.company;
  const users = await api(`${base(ctx)}/users`);
  const { roles, modules } = ctx.catalog;
  const cols = [{ key: 'resumen', name: 'Resumen' }, ...modules.filter((m) => c.modules.includes(m.key))];
  tool(ctx, 'Nuevo usuario', () => modal({
    title: 'Nuevo usuario', submit: 'Crear usuario',
    body: `<label class="field"><span>Nombre</span><input class="input" name="name" required autofocus /></label>
      <label class="field"><span>Rol</span><select class="input" name="role">${options(Object.keys(roles))}</select></label>`,
    onSubmit: async (form) => {
      const ok = await attempt(() => api(`${base(ctx)}/users`, { method: 'POST', body: formData(form) }));
      if (!ok) return false;
      toast('Usuario creado.'); ctx.tools.innerHTML = ''; await usuarios(el, ctx);
    },
  }));

  el.innerHTML = `<div style="display:grid;gap:24px">
    <div class="table-wrap"><table><thead><tr><th>Usuario</th><th>Rol</th><th>Puede usar</th></tr></thead>
      <tbody>${users.map((u) => `<tr><td>${esc(u.name)}</td><td><span class="pill base">${esc(u.role)}</span></td>
        <td class="small muted">${cols.filter((m) => roles[u.role]?.includes(m.key)).map((m) => esc(m.name)).join(', ')}</td></tr>`).join('')}</tbody></table></div>
    <div><h3 style="margin-bottom:4px">Permisos por rol</h3><p class="muted small" style="margin-bottom:10px">Prueba “Ver el sistema como” en el menú lateral para ver el sistema con los ojos de cada rol. ${users.length} de ${c.seats} usuarios contratados.</p>
      <div class="table-wrap"><table class="matrix"><thead><tr><th>Rol</th>${cols.map((m) => `<th class="c">${esc(m.name)}</th>`).join('')}</tr></thead>
      <tbody>${Object.entries(roles).map(([r, acc]) => `<tr><td>${esc(r)}</td>${cols.map((m) => acc.includes(m.key) ? '<td class="yes" aria-label="Sí">✓</td>' : '<td class="no" aria-label="No">—</td>').join('')}</tr>`).join('')}</tbody></table></div>
    </div></div>`;
}

// ====================================================================
// Sucursales
// ====================================================================
export async function sucursales(el, ctx) {
  const c = ctx.company;
  const list = await api(`${base(ctx)}/branches`);
  tool(ctx, 'Nueva sucursal', () => modal({
    title: 'Nueva sucursal o almacén', submit: 'Crear',
    body: `<label class="field"><span>Nombre</span><input class="input" name="name" required autofocus /></label>
      <label class="field"><span>Tipo</span><select class="input" name="kind">${options(['Tienda', 'Almacén'])}</select></label>`,
    onSubmit: async (form) => {
      const ok = await attempt(() => api(`${base(ctx)}/branches`, { method: 'POST', body: formData(form) }));
      if (!ok) return false;
      toast('Sucursal creada.'); ctx.tools.innerHTML = ''; await sucursales(el, ctx);
    },
  }));
  el.innerHTML = `<div style="display:grid;gap:16px">
    <div class="table-wrap"><table><thead><tr><th>Nombre</th><th>Tipo</th></tr></thead>
      <tbody>${list.map((b) => `<tr><td>${icon('sucursales').replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px;margin-right:8px;color:var(--slate)"')}${esc(b.name)}</td><td><span class="pill ${b.kind === 'Almacén' ? 'info' : 'base'}">${esc(b.kind)}</span></td></tr>`).join('')}</tbody></table></div>
    <p class="note">Contratadas: ${c.branches} sucursales y ${c.registers} cajas. Existencias por ubicación y transferencias entre sucursales se diseñan con el cliente según cómo mueve su mercancía.</p></div>`;
}

// ====================================================================
// Lotes y vencimientos
// ====================================================================
export async function lotes(el, ctx) {
  const c = ctx.company;
  const products = (await api(`${base(ctx)}/products`)).filter((p) => p.expiry).sort((a, b) => a.expiry.localeCompare(b.expiry));
  el.innerHTML = products.length ? `<div style="display:grid;gap:12px">
    <p class="muted">Ordenado del más próximo a vencer. En el prototipo cada producto tiene un lote; en el sistema real, al vender sale primero el lote que vence antes. Alerta configurada a ${c.alert_expiry_days} días.</p>
    <div class="table-wrap"><table><thead><tr><th>Producto</th><th>Lote</th><th>Vencimiento</th><th class="r">Existencia</th><th class="r">Valor a costo</th></tr></thead>
    <tbody>${products.map((p) => `<tr><td>${esc(p.name)}</td><td class="num small">${esc(p.lot || '')}</td><td class="nowrap">${expiryPill(p, c)}</td>
      <td class="r num">${qty(p.stock)} <span class="muted small">${esc(p.unit)}</span></td><td class="r num">${money(p.stock * p.cost, c)}</td></tr>`).join('')}</tbody></table></div></div>`
    : '<div class="empty"><h3>No hay productos con vencimiento</h3><p class="muted">Agrega lote y fecha de vencimiento al crear productos en Inventario.</p></div>';
}

// ====================================================================
// Caja
// ====================================================================
export async function caja(el, ctx) {
  const c = ctx.company;
  const s = await api(`${base(ctx)}/cash`);
  const o = s.open;
  el.innerHTML = `<div style="display:grid;gap:22px">
    ${o ? `
      <div class="kpis">
        <div class="kpi accent"><span>Caja abierta</span><b>${dateTime(o.opened_at)}</b><small>Turno en curso</small></div>
        <div class="kpi"><span>Fondo inicial</span><b>${money(o.opening_amount, c)}</b></div>
        <div class="kpi"><span>Cobrado en efectivo</span><b>${money(o.cash_sales, c)}</b></div>
        <div class="kpi"><span>Debe haber en caja</span><b>${money(o.opening_amount + o.cash_sales, c)}</b></div>
      </div>
      <div class="two-col">
        <div class="panel"><h3>Cobros del turno</h3>${o.by_method.length ? hbars(o.by_method, { label: (x) => x.method, value: (x) => Math.max(0, x.total), format: (x) => `${money(x.total, c)} (${x.count})` }) : '<p class="muted">Aún no hay cobros en este turno. Haz una venta en el punto de venta.</p>'}</div>
        <form class="panel" id="close" style="display:grid;gap:12px"><h3>Cerrar caja</h3>
          <label class="field"><span>Efectivo contado</span><input class="input" name="counted" type="number" min="0" step="0.01" required /></label>
          <p class="muted small" id="diff">Cuenta el efectivo y escríbelo para ver si cuadra.</p>
          <button class="btn">Cerrar caja</button></form>
      </div>` : `
      <form class="panel" id="open" style="display:grid;gap:12px;max-width:420px"><h3>Abrir caja</h3>
        <p class="muted">Registra el fondo con el que empieza el turno. Desde ese momento se suman los cobros en efectivo.</p>
        <label class="field"><span>Fondo inicial</span><input class="input" name="amount" type="number" min="0" step="0.01" value="50" required /></label>
        <button class="btn">Abrir caja</button></form>`}
    ${s.history.length ? `<div><h3 style="margin-bottom:10px">Cierres anteriores</h3><div class="table-wrap"><table>
      <thead><tr><th>Apertura</th><th>Cierre</th><th class="r">Esperado</th><th class="r">Contado</th><th class="r">Diferencia</th></tr></thead>
      <tbody>${s.history.map((h) => { const exp = h.opening_amount + h.cash_sales; const d = h.counted_amount - exp; return `<tr>
        <td class="small">${dateTime(h.opened_at)}</td><td class="small">${dateTime(h.closed_at)}</td><td class="r num">${money(exp, c)}</td><td class="r num">${money(h.counted_amount, c)}</td>
        <td class="r">${Math.abs(d) < 0.01 ? '<span class="pill ok">Cuadra</span>' : `<span class="pill ${d < 0 ? 'bad' : 'warn'}">${d > 0 ? '+' : '−'}${money(Math.abs(d), c)}</span>`}</td></tr>`; }).join('')}</tbody></table></div></div>` : ''}
  </div>`;

  el.querySelector('#open')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const ok = await attempt(() => api(`${base(ctx)}/cash/open`, { method: 'POST', body: { amount: +formData(e.target).amount } }));
    if (ok) { toast('Caja abierta.'); await caja(el, ctx); }
  });
  const close = el.querySelector('#close');
  if (close) {
    const expected = o.opening_amount + o.cash_sales;
    close.counted.addEventListener('input', (e) => {
      const d = (+e.target.value || 0) - expected;
      el.querySelector('#diff').innerHTML = Math.abs(d) < 0.01 ? '<span class="pill ok">La caja cuadra</span>'
        : `<span class="pill ${d < 0 ? 'bad' : 'warn'}">${d < 0 ? 'Faltan' : 'Sobran'} ${money(Math.abs(d), c)}</span>`;
    });
    close.addEventListener('submit', async (e) => {
      e.preventDefault();
      const ok = await attempt(() => api(`${base(ctx)}/cash/close`, { method: 'POST', body: { counted: +formData(e.target).counted } }));
      if (ok) { toast('Caja cerrada.'); await caja(el, ctx); }
    });
  }
}

