import { all, one, value, column, insert, insertMany, tx } from './db.js';
import { seedCompanyData, sectorDefaults, stamp } from './sample-data.js';

export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const BASE_MODULES = ['inventario', 'ventas', 'compras', 'clientes', 'reportes', 'usuarios'];

/** Qué módulos ve cada rol. 'configuracion', 'descubrimiento' y 'propuesta' son vistas de la demo. */
export const ROLE_ACCESS = {
  'Dueño':         ['resumen', 'inventario', 'ventas', 'compras', 'clientes', 'reportes', 'usuarios', 'credito', 'sucursales', 'cotizaciones', 'lotes', 'caja', 'configuracion'],
  'Administrador': ['resumen', 'inventario', 'ventas', 'compras', 'clientes', 'reportes', 'credito', 'sucursales', 'cotizaciones', 'lotes', 'caja'],
  'Cajero':        ['resumen', 'ventas', 'clientes', 'cotizaciones', 'caja'],
  'Almacén':       ['resumen', 'inventario', 'compras', 'lotes', 'sucursales'],
};

const JSON_FIELDS = ['payment_methods', 'units', 'price_lists'];
const round = (n) => Math.round(n * 100) / 100;
const today = () => stamp().slice(0, 10);
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return stamp(d).slice(0, 10); };

/** Agrupa filas hijas por una clave (p. ej. renglones por factura). */
const groupBy = (rows, key) => rows.reduce((m, r) => m.set(r[key], [...(m.get(r[key]) || []), r]), new Map());

function parseCompany(row) {
  if (!row) return row;
  const c = { ...row };
  JSON_FIELDS.forEach((f) => { c[f] = JSON.parse(c[f] || '[]'); });
  return c;
}

async function markStep(companyId, ...steps) {
  for (const s of steps) {
    await all('INSERT INTO demo_progress (company_id, step, done_at) VALUES (?, ?, ?) ON CONFLICT DO NOTHING', [companyId, s, stamp()]);
  }
}

// ---------- Catálogo ----------

export async function catalog() {
  const [modules, sectorRows, questions] = await Promise.all([
    all('SELECT * FROM modules ORDER BY sort'),
    all('SELECT * FROM sectors ORDER BY sort'),
    all('SELECT * FROM discovery_questions ORDER BY sort'),
  ]);
  return {
    modules,
    sectors: sectorRows.map((s) => ({
      ...s,
      default_modules: JSON.parse(s.default_modules),
      particularities: JSON.parse(s.particularities),
      units: JSON.parse(s.units),
      defaults: sectorDefaults(s.key),
    })),
    questions: questions.map((q) => ({ ...q, options: JSON.parse(q.options || '[]') })),
    roles: ROLE_ACCESS,
  };
}

// ---------- Empresas ----------

export function listCompanies() {
  return all(`
    SELECT c.id, c.name, c.sector_key, c.city, c.country, c.brand_color, c.created_at, s.name AS sector_name,
      (SELECT COUNT(*) FROM company_modules m WHERE m.company_id = c.id AND m.enabled = 1) AS module_count,
      (SELECT COUNT(*) FROM demo_progress p WHERE p.company_id = c.id) AS steps_done,
      (SELECT COUNT(*) FROM products p WHERE p.company_id = c.id) AS product_count
    FROM companies c JOIN sectors s ON s.key = c.sector_key
    ORDER BY c.created_at DESC, c.id DESC`);
}

export async function getCompany(id) {
  const c = parseCompany(await one(`SELECT c.*, s.name AS sector_name FROM companies c
    JOIN sectors s ON s.key = c.sector_key WHERE c.id = ?`, [id]));
  if (!c) throw new HttpError(404, 'No existe esa empresa.');
  c.modules = await column('SELECT module_key FROM company_modules WHERE company_id = ? AND enabled = 1', [id]);
  c.progress = await all('SELECT step, done_at FROM demo_progress WHERE company_id = ? ORDER BY step', [id]);
  return c;
}

export async function createCompany(input) {
  const name = String(input.name || '').trim();
  if (!name) throw new HttpError(400, 'Escribe el nombre de la empresa.');
  const sector = await one('SELECT * FROM sectors WHERE key = ?', [input.sector_key || 'general']);
  if (!sector) throw new HttpError(400, 'Elige un sector válido.');
  const defaults = sectorDefaults(sector.key);
  const now = stamp();

  const row = {
    name,
    sector_key: sector.key,
    contact_name: input.contact_name || null,
    country: input.country || 'Venezuela',
    city: input.city || 'Caracas',
    currency: input.currency || 'USD',
    currency_symbol: input.currency_symbol || '$',
    // null explícito = la empresa solo maneja una moneda.
    secondary_currency: 'secondary_currency' in input ? input.secondary_currency : 'Bs.',
    exchange_rate: 'exchange_rate' in input ? input.exchange_rate : 245.5,
    exchange_source: input.exchange_source || 'Tasa oficial del BCV, actualizada automáticamente',
    exchange_mode: input.exchange_mode === 'manual' ? 'manual' : 'auto',
    tax_name: input.tax_name || 'IVA',
    tax_rate: input.tax_rate ?? 16,
    receipt_format: input.receipt_format || defaults.receipt_format,
    payment_methods: JSON.stringify(input.payment_methods?.length ? input.payment_methods : defaults.payment_methods),
    units: JSON.stringify(input.units?.length ? input.units : JSON.parse(sector.units)),
    price_lists: JSON.stringify(input.price_lists?.length ? input.price_lists : defaults.price_lists),
    branches: Math.round(+input.branches) || 1,
    registers: Math.round(+input.registers) || 1,
    seats: Math.round(+input.seats) || 3,
    brand_color: /^#[0-9a-f]{6}$/i.test(input.brand_color || '') ? input.brand_color : defaults.brand_color,
    created_at: now,
    updated_at: now,
  };

  return tx(async () => {
    const cols = Object.keys(row);
    const id = await insert(`INSERT INTO companies (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`, Object.values(row));
    const optional = Array.isArray(input.modules) ? input.modules : JSON.parse(sector.default_modules);
    await setModules(id, [...BASE_MODULES, ...optional]);
    await seedCompanyData(id, sector.key, { firstName: input.contact_name || 'Dueño' });
    return getCompany(id);
  });
}

const EDITABLE = ['name', 'contact_name', 'country', 'city', 'currency', 'currency_symbol', 'secondary_currency', 'exchange_rate',
  'exchange_source', 'exchange_mode', 'tax_name', 'tax_rate', 'receipt_format', 'payment_methods', 'units', 'price_lists', 'branches', 'registers',
  'seats', 'alert_low_stock', 'alert_expiry_days', 'alert_overdue_days', 'brand_color', 'notes'];

export async function updateCompany(id, patch) {
  await getCompany(id);
  const fields = EDITABLE.filter((f) => f in patch);
  const toDb = (f) => {
    const v = patch[f];
    if (JSON_FIELDS.includes(f)) return JSON.stringify(v || []);
    return typeof v === 'boolean' ? (v ? 1 : 0) : v;
  };
  if (fields.length) {
    await all(`UPDATE companies SET ${fields.map((f) => `${f} = ?`).join(', ')}, updated_at = ? WHERE id = ?`,
      [...fields.map(toDb), stamp(), id]);
  }
  if (Array.isArray(patch.modules)) await setModules(id, [...BASE_MODULES, ...patch.modules]);
  return getCompany(id);
}

async function setModules(id, keys) {
  const valid = new Set(await column('SELECT key FROM modules'));
  await tx(async () => {
    await all('DELETE FROM company_modules WHERE company_id = ?', [id]);
    const rows = [...new Set(keys)].filter((k) => valid.has(k)).map((k) => [id, k, 1]);
    await insertMany('company_modules', ['company_id', 'module_key', 'enabled'], rows, { ids: false });
  });
}

export async function deleteCompany(id) {
  await all('DELETE FROM companies WHERE id = ?', [id]);
}

// ---------- Recorrido de la demo ----------

export async function resetProgress(id) {
  await all('DELETE FROM demo_progress WHERE company_id = ?', [id]);
  return (await getCompany(id)).progress;
}

export async function markReportViewed(id) {
  await markStep(id, 5);
  return (await getCompany(id)).progress;
}

// ---------- Inventario ----------

export function listProducts(companyId) {
  return all('SELECT * FROM products WHERE company_id = ? ORDER BY category, name', [companyId]);
}

export async function createProduct(companyId, p) {
  if (!p.name || !(p.price > 0)) throw new HttpError(400, 'El producto necesita nombre y precio.');
  const count = await value('SELECT COUNT(*) FROM products WHERE company_id = ?', [companyId]);
  const sku = p.sku || `PRD-${String(count + 1).padStart(3, '0')}`;
  const id = await insert(`INSERT INTO products (company_id, sku, name, category, unit, cost, price, wholesale_price, stock, min_stock,
    lot, expiry, location, requires_rx) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`, [
    companyId, sku, p.name, p.category || 'General', p.unit || 'unidad', +p.cost || 0, +p.price, p.wholesale_price || null,
    +p.min_stock || 0, p.lot || null, p.expiry || null, p.location || null, p.requires_rx ? 1 : 0]);
  if (+p.stock > 0) await adjustStock(companyId, id, +p.stock, 'Existencia inicial');
  return one('SELECT * FROM products WHERE id = ?', [id]);
}

/** Ajuste por conteo físico: deja la existencia en lo contado y registra la diferencia. */
export async function adjustStock(companyId, productId, counted, note = 'Conteo físico') {
  if (!Number.isFinite(counted) || counted < 0) throw new HttpError(400, 'Escribe cuánto contaste.');
  const p = await one('SELECT * FROM products WHERE id = ? AND company_id = ?', [productId, companyId]);
  if (!p) throw new HttpError(404, 'No existe ese producto.');
  const diff = round(counted - p.stock);
  await tx(async () => {
    await all('UPDATE products SET stock = ? WHERE id = ?', [counted, productId]);
    if (diff !== 0) await all('INSERT INTO stock_moves (company_id, product_id, kind, qty, ref, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [companyId, productId, 'ajuste', diff, note, stamp()]);
  });
  return one('SELECT * FROM products WHERE id = ?', [productId]);
}

export function productMoves(companyId, productId) {
  return all('SELECT * FROM stock_moves WHERE company_id = ? AND product_id = ? ORDER BY created_at DESC, id DESC LIMIT 30',
    [companyId, productId]);
}

// ---------- Compras ----------

export function listSuppliers(companyId) {
  return all(`SELECT s.*, (SELECT COUNT(*) FROM purchases p WHERE p.supplier_id = s.id) AS orders
    FROM suppliers s WHERE company_id = ? ORDER BY name`, [companyId]);
}

export async function createSupplier(companyId, s) {
  if (!s.name) throw new HttpError(400, 'El proveedor necesita un nombre.');
  const id = await insert('INSERT INTO suppliers (company_id, name, contact, phone, email) VALUES (?, ?, ?, ?, ?)',
    [companyId, s.name, s.contact || null, s.phone || null, s.email || null]);
  return one('SELECT * FROM suppliers WHERE id = ?', [id]);
}

export async function listPurchases(companyId) {
  const [rows, items] = await Promise.all([
    all(`SELECT p.*, s.name AS supplier_name FROM purchases p LEFT JOIN suppliers s ON s.id = p.supplier_id
      WHERE p.company_id = ? ORDER BY p.created_at DESC, p.id DESC`, [companyId]),
    all(`SELECT i.*, pr.name, pr.unit FROM purchase_items i JOIN products pr ON pr.id = i.product_id
      JOIN purchases p ON p.id = i.purchase_id WHERE p.company_id = ? ORDER BY i.id`, [companyId]),
  ]);
  const byPurchase = groupBy(items, 'purchase_id');
  return rows.map((r) => ({ ...r, items: byPurchase.get(r.id) || [] }));
}

/**
 * Registra la factura de un proveedor. Si la mercancía ya llegó (`receive`), las
 * existencias suben en el mismo paso; si no, queda "por recibir".
 */
export async function createPurchase(companyId, { supplier_id, items, invoice_number, invoice_date, receive = false }) {
  const lines = (items || []).filter((l) => l.product_id && +l.qty > 0);
  if (!lines.length) throw new HttpError(400, 'Agrega al menos un producto a la factura.');
  if (lines.some((l) => !(+l.cost >= 0))) throw new HttpError(400, 'Cada producto necesita su costo.');
  const id = await tx(async () => {
    const total = lines.reduce((t, l) => t + l.qty * l.cost, 0);
    const newId = await insert(`INSERT INTO purchases (company_id, supplier_id, status, total, created_at, invoice_number, invoice_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [companyId, supplier_id || null, 'ordenada', round(total), stamp(), String(invoice_number || '').trim() || null, invoice_date || today()]);
    await insertMany('purchase_items', ['purchase_id', 'product_id', 'qty', 'cost'],
      lines.map((l) => [newId, l.product_id, +l.qty, +l.cost]), { ids: false });
    if (receive) await receivePurchase(companyId, newId);
    return newId;
  });
  return (await listPurchases(companyId)).find((p) => p.id === id);
}

/** Recepción de mercancía: suma existencias, actualiza el costo y marca los pasos 1 y 2. */
export async function receivePurchase(companyId, purchaseId) {
  await tx(async () => {
    const p = await one('SELECT * FROM purchases WHERE id = ? AND company_id = ? FOR UPDATE', [purchaseId, companyId]);
    if (!p) throw new HttpError(404, 'No existe esa orden de compra.');
    if (p.status === 'recibida') throw new HttpError(409, 'Esta orden ya fue recibida.');
    const items = await all('SELECT * FROM purchase_items WHERE purchase_id = ?', [purchaseId]);
    const ref = p.invoice_number ? `Factura ${p.invoice_number}` : `Compra #${purchaseId}`;
    for (const i of items) await all('UPDATE products SET stock = stock + ?, cost = ? WHERE id = ?', [i.qty, i.cost, i.product_id]);
    await insertMany('stock_moves', ['company_id', 'product_id', 'kind', 'qty', 'ref', 'created_at'],
      items.map((i) => [companyId, i.product_id, 'entrada', i.qty, ref, stamp()]), { ids: false });
    await all('UPDATE purchases SET status = ?, received_at = ? WHERE id = ?', ['recibida', stamp(), purchaseId]);
    await markStep(companyId, 1, 2);
  });
  return { ok: true };
}

// ---------- Clientes ----------

export function listCustomers(companyId) {
  return all(`SELECT c.*,
      (SELECT COUNT(*) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta' AND s.status = 'confirmada') AS purchases,
      (SELECT COALESCE(SUM(total), 0) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta' AND s.status = 'confirmada') AS spent,
      (SELECT COALESCE(SUM(total - paid_amount), 0) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta' AND s.status = 'confirmada') AS balance,
      (SELECT MAX(created_at) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta') AS last_purchase
    FROM customers c WHERE company_id = ? ORDER BY name`, [companyId]);
}

export async function getCustomer(companyId, id) {
  const c = (await listCustomers(companyId)).find((x) => x.id === +id);
  if (!c) throw new HttpError(404, 'No existe ese cliente.');
  c.history = await all(`SELECT s.id, s.kind, s.status, s.total, s.paid_amount, s.payment_method, s.created_at,
      (SELECT string_agg(p.name, ', ') FROM sale_items i JOIN products p ON p.id = i.product_id WHERE i.sale_id = s.id) AS products
    FROM sales s WHERE s.customer_id = ? ORDER BY s.created_at DESC LIMIT 20`, [id]);
  return c;
}

export async function saveCustomer(companyId, c, id) {
  if (!c.name) throw new HttpError(400, 'El cliente necesita un nombre.');
  const vals = [c.name, c.phone || null, c.email || null, c.notes || null, +c.credit_limit || 0, c.price_list || 'Público', c.is_contractor ? 1 : 0];
  if (id) {
    await all('UPDATE customers SET name=?, phone=?, email=?, notes=?, credit_limit=?, price_list=?, is_contractor=? WHERE id=? AND company_id=?',
      [...vals, id, companyId]);
    return getCustomer(companyId, id);
  }
  const newId = await insert(`INSERT INTO customers (name, phone, email, notes, credit_limit, price_list, is_contractor, company_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, [...vals, companyId, stamp()]);
  return getCustomer(companyId, newId);
}

// ---------- Ventas, cotizaciones y cobros ----------

export async function listSales(companyId, kind = 'venta', limit = 40) {
  const rows = await all(`SELECT s.*, c.name AS customer_name FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
    WHERE s.company_id = ? AND s.kind = ? ORDER BY s.created_at DESC, s.id DESC LIMIT ?`, [companyId, kind, limit]);
  if (!rows.length) return [];
  const items = await all(`SELECT i.*, p.name, p.unit, p.sku FROM sale_items i JOIN products p ON p.id = i.product_id
    WHERE i.sale_id = ANY(?) ORDER BY i.id`, [rows.map((r) => r.id)]);
  const bySale = groupBy(items, 'sale_id');
  return rows.map((r) => ({ ...r, items: bySale.get(r.id) || [] }));
}

export async function getSale(companyId, id) {
  const s = await one(`SELECT s.*, c.name AS customer_name, c.phone AS customer_phone FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ? AND s.company_id = ?`, [id, companyId]);
  if (!s) throw new HttpError(404, 'No existe esa venta.');
  s.items = await all('SELECT i.*, p.name, p.unit, p.sku, p.lot FROM sale_items i JOIN products p ON p.id = i.product_id WHERE sale_id = ? ORDER BY i.id', [id]);
  s.payments = await all('SELECT * FROM payments WHERE sale_id = ? ORDER BY created_at, id', [id]);
  return s;
}

/**
 * Registra una venta o una cotización.
 * Venta: valida existencias, las descuenta y cobra (o deja la cuenta por cobrar si es a crédito).
 * Cotización: solo guarda el presupuesto; no toca existencias.
 */
export async function createSale(companyId, input) {
  const company = await getCompany(companyId);
  const kind = input.kind === 'cotizacion' ? 'cotizacion' : 'venta';
  const lines = (input.items || []).filter((l) => l.product_id && +l.qty > 0);
  if (!lines.length) throw new HttpError(400, 'Agrega al menos un producto.');
  if (input.customer_id) await getCustomer(companyId, input.customer_id);

  return tx(async () => {
    const priced = [];
    for (const l of lines) {
      const p = await one('SELECT * FROM products WHERE id = ? AND company_id = ? FOR UPDATE', [l.product_id, companyId]);
      if (!p) throw new HttpError(400, 'Uno de los productos ya no existe.');
      if (kind === 'venta' && p.stock < +l.qty) throw new HttpError(409, `No hay suficiente ${p.name}: quedan ${p.stock} ${p.unit}.`);
      priced.push({ p, qty: +l.qty, price: l.price != null ? +l.price : p.price });
    }
    const subtotal = priced.reduce((t, l) => t + l.qty * l.price, 0);
    const discountPct = Math.min(Math.max(+input.discount_pct || 0, 0), 100);
    const discount = subtotal * discountPct / 100;
    const tax = (subtotal - discount) * company.tax_rate / 100;
    const total = round(subtotal - discount + tax);
    const onCredit = kind === 'venta' && !!input.on_credit;

    if (onCredit) {
      if (!input.customer_id) throw new HttpError(400, 'Para vender a crédito elige un cliente.');
      const c = await getCustomer(companyId, input.customer_id);
      if (c.credit_limit > 0 && c.balance + total > c.credit_limit)
        throw new HttpError(409, `${c.name} superaría su límite de crédito (${company.currency_symbol}${c.credit_limit}).`);
    }

    const due = onCredit ? new Date(Date.now() + company.alert_overdue_days * 864e5) : null;
    const id = await insert(`INSERT INTO sales (company_id, customer_id, kind, status, subtotal, discount, tax, total, paid_amount,
      payment_method, on_credit, due_date, quote_id, rx_reference, exchange_rate, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`, [
      companyId, input.customer_id || null, kind, kind === 'venta' ? 'confirmada' : 'cotizada', round(subtotal), round(discount), round(tax),
      total, kind === 'venta' && !onCredit ? total : 0, onCredit ? 'Crédito' : (input.payment_method || null), onCredit ? 1 : 0,
      due ? stamp(due).slice(0, 10) : null, input.quote_id || null, input.rx_reference || null,
      company.secondary_currency ? company.exchange_rate : null, stamp()]);

    await insertMany('sale_items', ['sale_id', 'product_id', 'qty', 'price', 'cost'],
      priced.map((l) => [id, l.p.id, l.qty, l.price, l.p.cost]), { ids: false });

    if (kind === 'venta') {
      for (const l of priced) await all('UPDATE products SET stock = stock - ? WHERE id = ?', [l.qty, l.p.id]);
      await insertMany('stock_moves', ['company_id', 'product_id', 'kind', 'qty', 'ref', 'created_at'],
        priced.map((l) => [companyId, l.p.id, 'salida', -l.qty, `Venta #${id}`, stamp()]), { ids: false });
      await markStep(companyId, 3);
      if (!onCredit) {
        await all('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)',
          [companyId, id, total, input.payment_method || 'Efectivo', stamp()]);
        await markStep(companyId, 4);
      }
    }
    return getSale(companyId, id);
  });
}

export async function convertQuote(companyId, quoteId, extra = {}) {
  const q = await getSale(companyId, quoteId);
  if (q.kind !== 'cotizacion' || q.status !== 'cotizada') throw new HttpError(409, 'Esta cotización ya no se puede convertir.');
  return tx(async () => {
    const discount_pct = q.subtotal ? (q.discount / q.subtotal) * 100 : 0;
    const sale = await createSale(companyId, {
      kind: 'venta', customer_id: q.customer_id, discount_pct, quote_id: q.id,
      items: q.items.map((i) => ({ product_id: i.product_id, qty: i.qty, price: i.price })),
      payment_method: extra.payment_method, on_credit: extra.on_credit,
    });
    await all("UPDATE sales SET status = 'convertida' WHERE id = ?", [q.id]);
    return sale;
  });
}

export async function returnSale(companyId, saleId) {
  const s = await getSale(companyId, saleId);
  if (s.kind !== 'venta' || s.status !== 'confirmada') throw new HttpError(409, 'Solo se pueden devolver ventas confirmadas.');
  await tx(async () => {
    for (const i of s.items) await all('UPDATE products SET stock = stock + ? WHERE id = ?', [i.qty, i.product_id]);
    await insertMany('stock_moves', ['company_id', 'product_id', 'kind', 'qty', 'ref', 'created_at'],
      s.items.map((i) => [companyId, i.product_id, 'devolucion', i.qty, `Devolución venta #${saleId}`, stamp()]), { ids: false });
    if (s.paid_amount > 0) await all('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)',
      [companyId, saleId, -s.paid_amount, s.payment_method || 'Efectivo', stamp()]);
    await all("UPDATE sales SET status = 'devuelta' WHERE id = ?", [saleId]);
  });
  return getSale(companyId, saleId);
}

export async function registerPayment(companyId, saleId, { amount, method }) {
  const s = await getSale(companyId, saleId);
  const pending = round(s.total - s.paid_amount);
  const amt = round(Math.min(+amount || pending, pending));
  if (!(amt > 0)) throw new HttpError(409, 'Esta venta no tiene saldo pendiente.');
  await tx(async () => {
    await all('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)',
      [companyId, saleId, amt, method || 'Efectivo', stamp()]);
    await all('UPDATE sales SET paid_amount = paid_amount + ? WHERE id = ?', [amt, saleId]);
    await markStep(companyId, 4);
  });
  return getSale(companyId, saleId);
}

export function receivables(companyId) {
  return all(`SELECT s.id, s.total, s.paid_amount, s.total - s.paid_amount AS pending, s.due_date, s.created_at,
      c.id AS customer_id, c.name AS customer_name, c.credit_limit, c.is_contractor
    FROM sales s JOIN customers c ON c.id = s.customer_id
    WHERE s.company_id = ? AND s.kind = 'venta' AND s.status = 'confirmada' AND s.total - s.paid_amount > 0.004
    ORDER BY s.due_date, s.id`, [companyId]);
}

/** Abono de un cliente: se aplica a sus ventas a crédito, de la más antigua a la más nueva. */
export async function payCustomer(companyId, customerId, { amount, method }) {
  const open = (await receivables(companyId)).filter((r) => r.customer_id === +customerId)
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || '') || a.id - b.id);
  const owed = round(open.reduce((t, r) => t + r.pending, 0));
  if (!open.length) throw new HttpError(409, 'Este cliente no tiene saldo pendiente.');
  let left = round(Math.min(+amount || 0, owed));
  if (!(left > 0)) throw new HttpError(400, 'Escribe el monto del abono.');
  const applied = [];
  await tx(async () => {
    for (const r of open) {
      if (left <= 0) break;
      const v = round(Math.min(left, r.pending));
      await all('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)',
        [companyId, r.id, v, method || 'Efectivo', stamp()]);
      await all('UPDATE sales SET paid_amount = paid_amount + ? WHERE id = ?', [v, r.id]);
      applied.push({ sale_id: r.id, amount: v, settled: v >= round(r.pending) });
      left = round(left - v);
    }
    await markStep(companyId, 4);
  });
  const paid = round(applied.reduce((t, a) => t + a.amount, 0));
  return { applied, paid, balance: round(owed - paid) };
}

/** Últimos abonos recibidos sobre ventas a crédito. */
export function creditPayments(companyId, limit = 12) {
  return all(`SELECT p.id, p.amount, p.method, p.created_at, p.sale_id, c.name AS customer_name, c.id AS customer_id
    FROM payments p JOIN sales s ON s.id = p.sale_id JOIN customers c ON c.id = s.customer_id
    WHERE p.company_id = ? AND s.on_credit = 1 AND p.amount > 0 ORDER BY p.created_at DESC, p.id DESC LIMIT ?`, [companyId, limit]);
}

// ---------- Caja ----------

export async function cashStatus(companyId) {
  const open = await one('SELECT * FROM cash_sessions WHERE company_id = ? AND closed_at IS NULL ORDER BY id DESC LIMIT 1', [companyId]);
  const closed = await all('SELECT * FROM cash_sessions WHERE company_id = ? AND closed_at IS NOT NULL ORDER BY id DESC LIMIT 6', [companyId]);
  const history = [];
  for (const s of closed) history.push({ ...s, ...(await cashTotals(companyId, s.opened_at, s.closed_at)) });
  return { open: open ? { ...open, ...(await cashTotals(companyId, open.opened_at, stamp())) } : null, history };
}

async function cashTotals(companyId, from, to) {
  const rows = await all(`SELECT method, SUM(amount) AS total, COUNT(*) AS count FROM payments
    WHERE company_id = ? AND created_at BETWEEN ? AND ? GROUP BY method`, [companyId, from, to]);
  const cash = rows.find((r) => r.method === 'Efectivo')?.total || 0;
  return { by_method: rows, cash_sales: round(cash) };
}

export async function openCash(companyId, amount) {
  if ((await cashStatus(companyId)).open) throw new HttpError(409, 'Ya hay una caja abierta.');
  await all('INSERT INTO cash_sessions (company_id, opened_at, opening_amount) VALUES (?, ?, ?)', [companyId, stamp(), +amount || 0]);
  return cashStatus(companyId);
}

export async function closeCash(companyId, counted) {
  const { open } = await cashStatus(companyId);
  if (!open) throw new HttpError(409, 'No hay una caja abierta.');
  await all('UPDATE cash_sessions SET closed_at = ?, counted_amount = ? WHERE id = ?', [stamp(), +counted || 0, open.id]);
  return cashStatus(companyId);
}

// ---------- Sucursales, usuarios, descubrimiento ----------

export function listBranches(companyId) {
  return all('SELECT * FROM branches WHERE company_id = ? ORDER BY id', [companyId]);
}
export async function createBranch(companyId, { name, kind }) {
  if (!name) throw new HttpError(400, 'La sucursal necesita un nombre.');
  await all('INSERT INTO branches (company_id, name, kind) VALUES (?, ?, ?)', [companyId, name, kind || 'Tienda']);
  return listBranches(companyId);
}

export function listUsers(companyId) {
  return all('SELECT * FROM users WHERE company_id = ? ORDER BY id', [companyId]);
}
export async function createUser(companyId, { name, role }) {
  if (!name || !ROLE_ACCESS[role]) throw new HttpError(400, 'El usuario necesita nombre y un rol válido.');
  await all('INSERT INTO users (company_id, name, role) VALUES (?, ?, ?)', [companyId, name, role]);
  return listUsers(companyId);
}

export async function getDiscovery(companyId) {
  const rows = await all(`SELECT q.key, q.question, q.hint, q.options, COALESCE(a.answer, '') AS answer FROM discovery_questions q
    LEFT JOIN discovery_answers a ON a.question_key = q.key AND a.company_id = ? ORDER BY q.sort`, [companyId]);
  return rows.map((q) => ({ ...q, options: JSON.parse(q.options || '[]') }));
}
export async function saveDiscovery(companyId, answers) {
  await tx(async () => {
    for (const [k, v] of Object.entries(answers || {})) {
      await all(`INSERT INTO discovery_answers (company_id, question_key, answer) VALUES (?, ?, ?)
        ON CONFLICT (company_id, question_key) DO UPDATE SET answer = excluded.answer`, [companyId, k, String(v)]);
    }
  });
  return getDiscovery(companyId);
}

// ---------- Reportes ----------

export async function report(companyId) {
  const company = await getCompany(companyId);
  const t = today();
  const from = daysAgo(13);
  const sales = "s.company_id = ? AND s.kind = 'venta' AND s.status = 'confirmada'";

  const [todayRow, days, margin, top, byMethod, lowStock, expiring, recv, inventoryValue] = await Promise.all([
    one(`SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS total FROM sales s WHERE ${sales} AND left(created_at, 10) = ?`, [companyId, t]),
    all(`SELECT left(created_at, 10) AS day, COUNT(*) AS count, ROUND(SUM(total)::numeric, 2) AS total FROM sales s
      WHERE ${sales} AND left(created_at, 10) >= ? GROUP BY day ORDER BY day`, [companyId, from]),
    one(`SELECT COALESCE(SUM(i.qty * i.price), 0) AS revenue, COALESCE(SUM(i.qty * i.cost), 0) AS cost
      FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE ${sales} AND left(s.created_at, 10) >= ?`, [companyId, from]),
    all(`SELECT p.name, p.unit, ROUND(SUM(i.qty)::numeric, 1) AS qty, ROUND(SUM(i.qty * i.price)::numeric, 2) AS revenue,
        ROUND(SUM(i.qty * (i.price - i.cost))::numeric, 2) AS profit
      FROM sale_items i JOIN sales s ON s.id = i.sale_id JOIN products p ON p.id = i.product_id
      WHERE ${sales} AND left(s.created_at, 10) >= ? GROUP BY p.id ORDER BY revenue DESC LIMIT 6`, [companyId, from]),
    all(`SELECT method, ROUND(SUM(amount)::numeric, 2) AS total FROM payments
      WHERE company_id = ? AND left(created_at, 10) >= ? GROUP BY method ORDER BY total DESC`, [companyId, from]),
    all('SELECT id, name, unit, stock, min_stock FROM products WHERE company_id = ? AND stock <= min_stock ORDER BY stock / GREATEST(min_stock, 1)', [companyId]),
    company.modules.includes('lotes')
      ? all(`SELECT id, name, lot, expiry, stock, unit, (expiry::date - ?::date) AS days_left FROM products
          WHERE company_id = ? AND expiry IS NOT NULL AND expiry::date - ?::date <= ? ORDER BY expiry`, [t, companyId, t, company.alert_expiry_days])
      : [],
    receivables(companyId),
    one('SELECT ROUND(SUM(stock * cost)::numeric, 2) AS cost, ROUND(SUM(stock * price)::numeric, 2) AS retail FROM products WHERE company_id = ?', [companyId]),
  ]);

  const series = Array.from({ length: 14 }, (_, i) => {
    const key = daysAgo(13 - i);
    return days.find((x) => x.day === key) || { day: key, count: 0, total: 0 };
  });

  return {
    today: todayRow,
    period: { total: round(series.reduce((a, d) => a + d.total, 0)), count: series.reduce((a, d) => a + d.count, 0) },
    series,
    margin: { ...margin, pct: margin.revenue ? round(((margin.revenue - margin.cost) / margin.revenue) * 100) : 0, profit: round(margin.revenue - margin.cost) },
    top,
    by_method: byMethod,
    low_stock: lowStock,
    expiring,
    receivables: { total: round(recv.reduce((a, r) => a + r.pending, 0)), count: recv.length, overdue: recv.filter((r) => r.due_date && r.due_date < t).length },
    inventory_value: inventoryValue,
  };
}
