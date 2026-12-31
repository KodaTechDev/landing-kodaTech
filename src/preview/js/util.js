// Utilidades compartidas: API, formato, íconos, modales y avisos.
import logo from '../../assets/marca/kodatech-banner.png?url';

/** Logo de KodaTech, el mismo archivo que usa el landing. */
export const LOGO = logo;

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api/preview${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'No se pudo completar la acción.');
  return data;
}

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const nf = (d) => new Intl.NumberFormat('es-VE', { minimumFractionDigits: d, maximumFractionDigits: d });
const nf2 = nf(2);
const nf0 = nf(0);

/** Formatea un monto en la moneda principal de la empresa. */
export function money(n, company) {
  return `${company?.currency_symbol ?? '$'}${nf2.format(+n || 0)}`;
}
/** Equivalente en la moneda secundaria, si la empresa la usa. */
export function money2(n, company) {
  if (!company?.secondary_currency || !company?.exchange_rate) return '';
  return `${company.secondary_currency} ${nf2.format((+n || 0) * company.exchange_rate)}`;
}
export const qty = (n) => (Number.isInteger(+n) ? nf0.format(+n) : nf(1).format(+n));
export const int = (n) => nf0.format(+n || 0);
export const dec = (n) => nf2.format(+n || 0);
export const pct = (n) => `${nf(Number.isInteger(+n) ? 0 : 1).format(+n || 0)}%`;
export const plural = (n, one, many) => `${int(n)} ${+n === 1 ? one : many}`;

/** Interpreta 'YYYY-MM-DD' y 'YYYY-MM-DD HH:MM:SS' en hora local (no UTC). */
const parse = (s) => new Date(s.length === 10 ? `${s}T00:00` : s.replace(' ', 'T'));
export function date(s, opts = { day: 'numeric', month: 'short' }) {
  if (!s) return '';
  const d = parse(s);
  return d.toLocaleDateString('es-VE', opts);
}
export function dateTime(s) {
  if (!s) return '';
  const d = parse(s);
  return `${d.toLocaleDateString('es-VE', { day: 'numeric', month: 'short' })}, ${d.toLocaleTimeString('es-VE', { hour: 'numeric', minute: '2-digit' })}`;
}
export function initials(name) {
  return String(name || '?').split(/\s+/).filter((w) => w.length > 2 || /^[A-ZÁÉÍÓÚ]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';
}

// Íconos de trazo, en la línea de los de kodatech.dev.
const P = {
  resumen: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z"/>',
  inventario: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
  ventas: '<path d="M4 4h16v16l-3-2-3 2-2-2-2 2-3-2-3 2z"/><path d="M8 9h8M8 13h5"/>',
  compras: '<path d="M3 7h13v10H3zM16 10h3l2 3v4h-5"/><circle cx="7" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>',
  clientes: '<circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-6 7-6s7 2 7 6"/><path d="M16 4a4 4 0 0 1 0 8M22 21c0-3-2-5-4-5.5"/>',
  reportes: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  usuarios: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  credito: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
  sucursales: '<path d="M3 21h18M5 21V8l7-5 7 5v13"/><path d="M9 21v-6h6v6"/>',
  cotizaciones: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  lotes: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4M8 14h3"/>',
  caja: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8V5h10v3M3 13h18M12 16h0"/>',
  configuracion: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  descubrimiento: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h0"/>',
  propuesta: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h8M9 9h2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  print: '<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/>',
  farmacia: '<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
  ferreteria: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-.5-.5-2.5z"/>',
  minimarket: '<path d="M3 4h2l2.5 11h11L21 7H7"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  moda: '<path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3a4 4 0 0 1-8 0z"/>',
  general: '<path d="M3 9 5 4h14l2 5"/><path d="M4 9h16v11H4zM9 20v-6h6v6"/>',
};
export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[name] || P.general}</svg>`;
}

// ---------- Avisos ----------
export function toast(message, kind = 'ok') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`;
  el.textContent = message;
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 6000 : 3800);
}

/** Ejecuta una acción mostrando el error del servidor como aviso, sin romper la vista. */
export async function attempt(fn) {
  try { return await fn(); } catch (e) { toast(e.message, 'error'); return undefined; }
}

// ---------- Modal ----------
/**
 * Abre un diálogo. `body` es HTML; `onSubmit(form)` se llama al confirmar y si
 * devuelve false el diálogo queda abierto (p. ej. si el servidor rechazó la acción).
 */
export function modal({ title, body, submit = 'Guardar', cancel = 'Cancelar', onSubmit, wide = false, onOpen }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'modal';
  if (wide) dlg.style.width = 'min(760px, calc(100vw - 32px))';
  dlg.innerHTML = `<form method="dialog">
    <div class="modal-head"><h2>${esc(title)}</h2><button class="close" value="cancel" aria-label="Cerrar">×</button></div>
    <div class="modal-body">${body}</div>
    <div class="modal-foot">
      ${cancel ? `<button class="btn secondary" value="cancel" formnovalidate>${esc(cancel)}</button>` : ''}
      ${submit ? `<button class="btn" value="ok">${esc(submit)}</button>` : ''}
    </div></form>`;
  document.body.append(dlg);
  const form = dlg.querySelector('form');
  form.addEventListener('submit', async (e) => {
    if (e.submitter?.value !== 'ok') return;
    e.preventDefault();
    if (!form.reportValidity()) return;
    const btn = e.submitter; btn.disabled = true;
    const keep = onSubmit ? await onSubmit(form) : true;
    btn.disabled = false;
    if (keep !== false) dlg.close();
  });
  dlg.addEventListener('close', () => dlg.remove());
  dlg.showModal();
  onOpen?.(dlg);
  return dlg;
}

export const formData = (form) => Object.fromEntries(new FormData(form).entries());

export const options = (list, selected) => list.map((v) => {
  const [value, label] = Array.isArray(v) ? v : [v, v];
  return `<option value="${esc(value)}" ${String(value) === String(selected) ? 'selected' : ''}>${esc(label)}</option>`;
}).join('');
