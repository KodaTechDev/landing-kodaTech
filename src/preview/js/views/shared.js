import { esc } from '../util.js';

/** Los cinco pasos del recorrido, de la compra al reporte. */
export const STEPS = [
  { n: 1, title: 'Compra y recepción', text: 'Se registra la factura del proveedor y entra la mercancía.', view: 'compras' },
  { n: 2, title: 'Inventario', text: 'La mercancía recibida suma existencias automáticamente.', view: 'inventario' },
  { n: 3, title: 'Venta', text: 'Producto buscado, descuento y comprobante. Las existencias bajan.', view: 'ventas' },
  { n: 4, title: 'Cobro', text: 'Pago al momento, o a crédito y luego el abono en Por cobrar.', view: 'ventas' },
  { n: 5, title: 'Reporte', text: 'Ventas, existencias bajas y margen para el dueño.', view: 'reportes' },
];

export function topbar(active) {
  const link = (href, label, key) => `<a href="${href}" ${active === key ? 'aria-current="page"' : ''}>${label}</a>`;
  return `<header class="topbar"><div class="topbar-inner">
    <a class="brandmark" href="#/" aria-label="Koda, página de prueba">
      <img src="/kodatech-banner.png" alt="KodaTech" /><span class="product">Preview</span>
    </a>
    <nav class="topnav" aria-label="Principal">
      ${link('#/', 'Mis páginas', 'home')}
      ${link('#/mapa', 'Qué incluye', 'mapa')}
    </nav>
    <a class="btn" href="#/nueva">Crear mi página</a>
  </div></header>`;
}

/**
 * El trazo del recorrido. En el espacio de una empresa cada nodo se enciende cuando
 * el paso ocurre de verdad en los datos, y el siguiente pendiente parpadea.
 */
export function trace({ done = [], companyId = null } = {}) {
  const doneSet = new Set(done);
  const next = STEPS.find((s) => !doneSet.has(s.n))?.n;
  return `<ol class="trace">${STEPS.map((s) => {
    const cls = doneSet.has(s.n) ? 'done' : (companyId && s.n === next ? 'next' : '');
    const inner = `<h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>`;
    return `<li class="${cls}"><span class="pad">${doneSet.has(s.n) ? '✓' : s.n}</span>
      ${companyId ? `<a href="#/e/${companyId}/${s.view}">${inner}</a>` : inner}</li>`;
  }).join('')}</ol>`;
}
