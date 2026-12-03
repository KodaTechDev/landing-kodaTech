import { getDb } from './db.js';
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

function parseCompany(row) {
  if (!row) return row;
  const c = { ...row };
  JSON_FIELDS.forEach((f) => { c[f] = JSON.parse(c[f] || '[]'); });
  return c;
}

function markStep(db, companyId, ...steps) {
  const ins = db.prepare('INSERT OR IGNORE INTO demo_progress (company_id, step, done_at) VALUES (?, ?, ?)');
  steps.forEach((s) => ins.run(companyId, s, stamp()));
}

// ---------- Catálogo ----------

export function catalog() {
  const db = getDb();
  const sectors = db.prepare('SELECT * FROM sectors ORDER BY sort').all().map((s) => ({
    ...s,
    default_modules: JSON.parse(s.default_modules),
    particularities: JSON.parse(s.particularities),
    units: JSON.parse(s.units),
    defaults: sectorDefaults(s.key),
  }));
  return {
    modules: db.prepare('SELECT * FROM modules ORDER BY sort').all(),
    sectors,
    questions: db.prepare('SELECT * FROM discovery_questions ORDER BY sort').all().map((q) => ({ ...q, options: JSON.parse(q.options || '[]') })),
    roles: ROLE_ACCESS,
  };
}

// ---------- Empresas ----------

export function listCompanies() {
  const db = getDb();
  return db.prepare(`
    SELECT c.id, c.name, c.sector_key, c.city, c.country, c.brand_color, c.created_at, s.name AS sector_name,
      (SELECT COUNT(*) FROM company_modules m WHERE m.company_id = c.id AND m.enabled = 1) AS module_count,
      (SELECT COUNT(*) FROM demo_progress p WHERE p.company_id = c.id) AS steps_done,
      (SELECT COUNT(*) FROM products p WHERE p.company_id = c.id) AS product_count
    FROM companies c JOIN sectors s ON s.key = c.sector_key
    ORDER BY c.created_at DESC, c.id DESC`).all();
}

export function getCompany(id) {
  const db = getDb();
  const c = parseCompany(db.prepare(`SELECT c.*, s.name AS sector_name FROM companies c
    JOIN sectors s ON s.key = c.sector_key WHERE c.id = ?`).get(id));
  if (!c) throw new HttpError(404, 'No existe esa empresa.');
  c.modules = db.prepare('SELECT module_key FROM company_modules WHERE company_id = ? AND enabled = 1').pluck().all(id);
  c.progress = db.prepare('SELECT step, done_at FROM demo_progress WHERE company_id = ? ORDER BY step').all(id);
  return c;
}

export function createCompany(input) {
  const db = getDb();
  const name = String(input.name || '').trim();
  if (!name) throw new HttpError(400, 'Escribe el nombre de la empresa.');
  const sector = db.prepare('SELECT * FROM sectors WHERE key = ?').get(input.sector_key || 'general');
  if (!sector) throw new HttpError(400, 'Elige un sector válido.');
  const defaults = sectorDefaults(sector.key);
  const now = stamp();

  return db.transaction(() => {
    const info = db.prepare(`INSERT INTO companies (name, sector_key, contact_name, country, city, currency, currency_symbol,
      secondary_currency, exchange_rate, exchange_source, exchange_mode, tax_name, tax_rate, receipt_format, payment_methods, units, price_lists,
      branches, registers, seats, brand_color, created_at, updated_at)
      VALUES (@name, @sector_key, @contact_name, @country, @city, @currency, @currency_symbol, @secondary_currency, @exchange_rate,
      @exchange_source, @exchange_mode, @tax_name, @tax_rate, @receipt_format, @payment_methods, @units, @price_lists, @branches, @registers, @seats,
      @brand_color, @now, @now)`).run({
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
      branches: +input.branches || 1,
      registers: +input.registers || 1,
      seats: +input.seats || 3,
      brand_color: /^#[0-9a-f]{6}$/i.test(input.brand_color || '') ? input.brand_color : defaults.brand_color,
      now,
    });
    const id = Number(info.lastInsertRowid);
    const optional = Array.isArray(input.modules) ? input.modules : JSON.parse(sector.default_modules);
    setModules(id, [...BASE_MODULES, ...optional], db);
    seedCompanyData(db, id, sector.key, { firstName: input.contact_name || 'Dueño' });
    return getCompany(id);
  })();
}

const EDITABLE = ['name', 'contact_name', 'country', 'city', 'currency', 'currency_symbol', 'secondary_currency', 'exchange_rate',
  'exchange_source', 'exchange_mode', 'tax_name', 'tax_rate', 'receipt_format', 'payment_methods', 'units', 'price_lists', 'branches', 'registers',
  'seats', 'alert_low_stock', 'alert_expiry_days', 'alert_overdue_days', 'brand_color', 'notes'];

export function updateCompany(id, patch) {
  const db = getDb();
  getCompany(id);
  const fields = EDITABLE.filter((f) => f in patch);
  if (fields.length) {
    const values = Object.fromEntries(fields.map((f) => [f, JSON_FIELDS.includes(f) ? JSON.stringify(patch[f] || []) : patch[f]]));
    db.prepare(`UPDATE companies SET ${fields.map((f) => `${f} = @${f}`).join(', ')}, updated_at = @now WHERE id = @id`)
      .run({ ...values, now: stamp(), id });
  }
  if (Array.isArray(patch.modules)) setModules(id, [...BASE_MODULES, ...patch.modules], db);
  return getCompany(id);
}

function setModules(id, keys, db = getDb()) {
  const valid = new Set(db.prepare('SELECT key FROM modules').pluck().all());
  db.prepare('DELETE FROM company_modules WHERE company_id = ?').run(id);
  const ins = db.prepare('INSERT INTO company_modules (company_id, module_key, enabled) VALUES (?, ?, 1)');
  [...new Set(keys)].filter((k) => valid.has(k)).forEach((k) => ins.run(id, k));
}

export function deleteCompany(id) {
  getDb().prepare('DELETE FROM companies WHERE id = ?').run(id);
}

// ---------- Recorrido de la demo ----------

export function resetProgress(id) {
  getDb().prepare('DELETE FROM demo_progress WHERE company_id = ?').run(id);
  return getCompany(id).progress;
}

export function markReportViewed(id) {
  const db = getDb();
  markStep(db, id, 5);
  return getCompany(id).progress;
}

// ---------- Inventario ----------

export function listProducts(companyId) {
  return getDb().prepare('SELECT * FROM products WHERE company_id = ? ORDER BY category, name').all(companyId);
}

export function createProduct(companyId, p) {
  const db = getDb();
  if (!p.name || !(p.price > 0)) throw new HttpError(400, 'El producto necesita nombre y precio.');
  const count = db.prepare('SELECT COUNT(*) FROM products WHERE company_id = ?').pluck().get(companyId);
  const sku = p.sku || `PRD-${String(count + 1).padStart(3, '0')}`;
  const info = db.prepare(`INSERT INTO products (company_id, sku, name, category, unit, cost, price, wholesale_price, stock, min_stock,
    lot, expiry, location, requires_rx) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`).run(
    companyId, sku, p.name, p.category || 'General', p.unit || 'unidad', +p.cost || 0, +p.price, p.wholesale_price || null,
    +p.min_stock || 0, p.lot || null, p.expiry || null, p.location || null, p.requires_rx ? 1 : 0);
  const id = info.lastInsertRowid;
  if (+p.stock > 0) adjustStock(companyId, id, +p.stock, 'Existencia inicial');
  return db.prepare('SELECT * FROM products WHERE id = ?').get(id);
}

/** Ajuste por conteo físico: deja la existencia en lo contado y registra la diferencia. */
export function adjustStock(companyId, productId, counted, note = 'Conteo físico') {
  const db = getDb();
  const p = db.prepare('SELECT * FROM products WHERE id = ? AND company_id = ?').get(productId, companyId);
  if (!p) throw new HttpError(404, 'No existe ese producto.');
  const diff = round(counted - p.stock);
  db.transaction(() => {
    db.prepare('UPDATE products SET stock = ? WHERE id = ?').run(counted, productId);
    if (diff !== 0) db.prepare('INSERT INTO stock_moves (company_id, product_id, kind, qty, ref, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(companyId, productId, 'ajuste', diff, note, stamp());
  })();
  return db.prepare('SELECT * FROM products WHERE id = ?').get(productId);
}

export function productMoves(companyId, productId) {
  return getDb().prepare('SELECT * FROM stock_moves WHERE company_id = ? AND product_id = ? ORDER BY created_at DESC, id DESC LIMIT 30')
    .all(companyId, productId);
}

// ---------- Compras ----------

export function listSuppliers(companyId) {
  return getDb().prepare(`SELECT s.*, (SELECT COUNT(*) FROM purchases p WHERE p.supplier_id = s.id) AS orders
    FROM suppliers s WHERE company_id = ? ORDER BY name`).all(companyId);
}

export function createSupplier(companyId, s) {
  if (!s.name) throw new HttpError(400, 'El proveedor necesita un nombre.');
  const db = getDb();
  const id = db.prepare('INSERT INTO suppliers (company_id, name, contact, phone, email) VALUES (?, ?, ?, ?, ?)')
    .run(companyId, s.name, s.contact || null, s.phone || null, s.email || null).lastInsertRowid;
  return db.prepare('SELECT * FROM suppliers WHERE id = ?').get(id);
}

export function listPurchases(companyId) {
  const db = getDb();
  const rows = db.prepare(`SELECT p.*, s.name AS supplier_name FROM purchases p LEFT JOIN suppliers s ON s.id = p.supplier_id
    WHERE p.company_id = ? ORDER BY p.created_at DESC, p.id DESC`).all(companyId);
  const items = db.prepare(`SELECT i.*, pr.name, pr.unit FROM purchase_items i JOIN products pr ON pr.id = i.product_id WHERE purchase_id = ?`);
  return rows.map((r) => ({ ...r, items: items.all(r.id) }));
}

/**
 * Registra la factura de un proveedor. Si la mercancía ya llegó (`receive`), las
 * existencias suben en el mismo paso; si no, queda "por recibir".
 */
export function createPurchase(companyId, { supplier_id, items, invoice_number, invoice_date, receive = false }) {
  const db = getDb();
  const lines = (items || []).filter((l) => l.product_id && +l.qty > 0);
  if (!lines.length) throw new HttpError(400, 'Agrega al menos un producto a la factura.');
  if (lines.some((l) => !(+l.cost >= 0))) throw new HttpError(400, 'Cada producto necesita su costo.');
  const id = db.transaction(() => {
    const total = lines.reduce((t, l) => t + l.qty * l.cost, 0);
    const newId = db.prepare(`INSERT INTO purchases (company_id, supplier_id, status, total, created_at, invoice_number, invoice_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(companyId, supplier_id || null, 'ordenada', round(total), stamp(), String(invoice_number || '').trim() || null, invoice_date || today()).lastInsertRowid;
    const ins = db.prepare('INSERT INTO purchase_items (purchase_id, product_id, qty, cost) VALUES (?, ?, ?, ?)');
    lines.forEach((l) => ins.run(newId, l.product_id, +l.qty, +l.cost));
    return newId;
  })();
  if (receive) receivePurchase(companyId, id);
  return listPurchases(companyId).find((p) => p.id === id);
}

/** Recepción de mercancía: suma existencias, actualiza el costo y marca los pasos 1 y 2. */
export function receivePurchase(companyId, purchaseId) {
  const db = getDb();
  const p = db.prepare('SELECT * FROM purchases WHERE id = ? AND company_id = ?').get(purchaseId, companyId);
  if (!p) throw new HttpError(404, 'No existe esa orden de compra.');
  if (p.status === 'recibida') throw new HttpError(409, 'Esta orden ya fue recibida.');
  db.transaction(() => {
    const items = db.prepare('SELECT * FROM purchase_items WHERE purchase_id = ?').all(purchaseId);
    const upd = db.prepare('UPDATE products SET stock = stock + ?, cost = ? WHERE id = ?');
    const mv = db.prepare('INSERT INTO stock_moves (company_id, product_id, kind, qty, ref, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    const ref = p.invoice_number ? `Factura ${p.invoice_number}` : `Compra #${purchaseId}`;
    items.forEach((i) => { upd.run(i.qty, i.cost, i.product_id); mv.run(companyId, i.product_id, 'entrada', i.qty, ref, stamp()); });
    db.prepare('UPDATE purchases SET status = ?, received_at = ? WHERE id = ?').run('recibida', stamp(), purchaseId);
    markStep(db, companyId, 1, 2);
  })();
  return { ok: true };
}

// ---------- Clientes ----------

export function listCustomers(companyId) {
  return getDb().prepare(`SELECT c.*,
      (SELECT COUNT(*) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta' AND s.status = 'confirmada') AS purchases,
      (SELECT COALESCE(SUM(total), 0) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta' AND s.status = 'confirmada') AS spent,
      (SELECT COALESCE(SUM(total - paid_amount), 0) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta' AND s.status = 'confirmada') AS balance,
      (SELECT MAX(created_at) FROM sales s WHERE s.customer_id = c.id AND s.kind = 'venta') AS last_purchase
    FROM customers c WHERE company_id = ? ORDER BY name`).all(companyId);
}

export function getCustomer(companyId, id) {
  const db = getDb();
  const c = listCustomers(companyId).find((x) => x.id === +id);
  if (!c) throw new HttpError(404, 'No existe ese cliente.');
  c.history = db.prepare(`SELECT s.id, s.kind, s.status, s.total, s.paid_amount, s.payment_method, s.created_at,
      (SELECT GROUP_CONCAT(p.name, ', ') FROM sale_items i JOIN products p ON p.id = i.product_id WHERE i.sale_id = s.id) AS products
    FROM sales s WHERE s.customer_id = ? ORDER BY s.created_at DESC LIMIT 20`).all(id);
  return c;
}

export function saveCustomer(companyId, c, id) {
  const db = getDb();
  if (!c.name) throw new HttpError(400, 'El cliente necesita un nombre.');
  const vals = [c.name, c.phone || null, c.email || null, c.notes || null, +c.credit_limit || 0, c.price_list || 'Público', c.is_contractor ? 1 : 0];
  if (id) {
    db.prepare(`UPDATE customers SET name=?, phone=?, email=?, notes=?, credit_limit=?, price_list=?, is_contractor=? WHERE id=? AND company_id=?`)
      .run(...vals, id, companyId);
    return getCustomer(companyId, id);
  }
  const newId = db.prepare(`INSERT INTO customers (name, phone, email, notes, credit_limit, price_list, is_contractor, company_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(...vals, companyId, stamp()).lastInsertRowid;
  return getCustomer(companyId, newId);
}

// ---------- Ventas, cotizaciones y cobros ----------

export function listSales(companyId, kind = 'venta', limit = 40) {
  const db = getDb();
  const rows = db.prepare(`SELECT s.*, c.name AS customer_name FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
    WHERE s.company_id = ? AND s.kind = ? ORDER BY s.created_at DESC, s.id DESC LIMIT ?`).all(companyId, kind, limit);
  const items = db.prepare('SELECT i.*, p.name, p.unit, p.sku FROM sale_items i JOIN products p ON p.id = i.product_id WHERE sale_id = ?');
  return rows.map((r) => ({ ...r, items: items.all(r.id) }));
}

export function getSale(companyId, id) {
  const s = getDb().prepare(`SELECT s.*, c.name AS customer_name, c.phone AS customer_phone FROM sales s
    LEFT JOIN customers c ON c.id = s.customer_id WHERE s.id = ? AND s.company_id = ?`).get(id, companyId);
  if (!s) throw new HttpError(404, 'No existe esa venta.');
  s.items = getDb().prepare('SELECT i.*, p.name, p.unit, p.sku, p.lot FROM sale_items i JOIN products p ON p.id = i.product_id WHERE sale_id = ?').all(id);
  s.payments = getDb().prepare('SELECT * FROM payments WHERE sale_id = ? ORDER BY created_at').all(id);
  return s;
}

/**
 * Registra una venta o una cotización.
 * Venta: valida existencias, las descuenta y cobra (o deja la cuenta por cobrar si es a crédito).
 * Cotización: solo guarda el presupuesto; no toca existencias.
 */
export function createSale(companyId, input) {
  const db = getDb();
  const company = getCompany(companyId);
  const kind = input.kind === 'cotizacion' ? 'cotizacion' : 'venta';
  const lines = (input.items || []).filter((l) => l.product_id && +l.qty > 0);
  if (!lines.length) throw new HttpError(400, 'Agrega al menos un producto.');
  if (input.customer_id) getCustomer(companyId, input.customer_id);

  return db.transaction(() => {
    const getP = db.prepare('SELECT * FROM products WHERE id = ? AND company_id = ?');
    const priced = lines.map((l) => {
      const p = getP.get(l.product_id, companyId);
      if (!p) throw new HttpError(400, 'Uno de los productos ya no existe.');
      if (kind === 'venta' && p.stock < +l.qty) throw new HttpError(409, `No hay suficiente ${p.name}: quedan ${p.stock} ${p.unit}.`);
      return { p, qty: +l.qty, price: l.price != null ? +l.price : p.price };
    });
    const subtotal = priced.reduce((t, l) => t + l.qty * l.price, 0);
    const discountPct = Math.min(Math.max(+input.discount_pct || 0, 0), 100);
    const discount = subtotal * discountPct / 100;
    const tax = (subtotal - discount) * company.tax_rate / 100;
    const total = round(subtotal - discount + tax);
    const onCredit = kind === 'venta' && !!input.on_credit;

    if (onCredit) {
      if (!input.customer_id) throw new HttpError(400, 'Para vender a crédito elige un cliente.');
      const c = getCustomer(companyId, input.customer_id);
      if (c.credit_limit > 0 && c.balance + total > c.credit_limit)
        throw new HttpError(409, `${c.name} superaría su límite de crédito (${company.currency_symbol}${c.credit_limit}).`);
    }

    const due = onCredit ? new Date(Date.now() + company.alert_overdue_days * 864e5) : null;
    const id = db.prepare(`INSERT INTO sales (company_id, customer_id, kind, status, subtotal, discount, tax, total, paid_amount,
      payment_method, on_credit, due_date, quote_id, rx_reference, exchange_rate, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(
      companyId, input.customer_id || null, kind, kind === 'venta' ? 'confirmada' : 'cotizada', round(subtotal), round(discount), round(tax),
      total, kind === 'venta' && !onCredit ? total : 0, onCredit ? 'Crédito' : (input.payment_method || null), onCredit ? 1 : 0,
      due ? stamp(due).slice(0, 10) : null, input.quote_id || null, input.rx_reference || null,
      company.secondary_currency ? company.exchange_rate : null, stamp()).lastInsertRowid;

    const insItem = db.prepare('INSERT INTO sale_items (sale_id, product_id, qty, price, cost) VALUES (?, ?, ?, ?, ?)');
    const updStock = db.prepare('UPDATE products SET stock = stock - ? WHERE id = ?');
    const mv = db.prepare('INSERT INTO stock_moves (company_id, product_id, kind, qty, ref, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    priced.forEach((l) => {
      insItem.run(id, l.p.id, l.qty, l.price, l.p.cost);
      if (kind === 'venta') { updStock.run(l.qty, l.p.id); mv.run(companyId, l.p.id, 'salida', -l.qty, `Venta #${id}`, stamp()); }
    });

    if (kind === 'venta') {
      markStep(db, companyId, 3);
      if (!onCredit) {
        db.prepare('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(companyId, id, total, input.payment_method || 'Efectivo', stamp());
        markStep(db, companyId, 4);
      }
    }
    return getSale(companyId, id);
  })();
}

export function convertQuote(companyId, quoteId, extra = {}) {
  const db = getDb();
  const q = getSale(companyId, quoteId);
  if (q.kind !== 'cotizacion' || q.status !== 'cotizada') throw new HttpError(409, 'Esta cotización ya no se puede convertir.');
  return db.transaction(() => {
    const discount_pct = q.subtotal ? (q.discount / q.subtotal) * 100 : 0;
    const sale = createSale(companyId, {
      kind: 'venta', customer_id: q.customer_id, discount_pct, quote_id: q.id,
      items: q.items.map((i) => ({ product_id: i.product_id, qty: i.qty, price: i.price })),
      payment_method: extra.payment_method, on_credit: extra.on_credit,
    });
    db.prepare("UPDATE sales SET status = 'convertida' WHERE id = ?").run(q.id);
    return sale;
  })();
}

export function returnSale(companyId, saleId) {
  const db = getDb();
  const s = getSale(companyId, saleId);
  if (s.kind !== 'venta' || s.status !== 'confirmada') throw new HttpError(409, 'Solo se pueden devolver ventas confirmadas.');
  db.transaction(() => {
    const upd = db.prepare('UPDATE products SET stock = stock + ? WHERE id = ?');
    const mv = db.prepare('INSERT INTO stock_moves (company_id, product_id, kind, qty, ref, created_at) VALUES (?, ?, ?, ?, ?, ?)');
    s.items.forEach((i) => { upd.run(i.qty, i.product_id); mv.run(companyId, i.product_id, 'devolucion', i.qty, `Devolución venta #${saleId}`, stamp()); });
    if (s.paid_amount > 0) db.prepare('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(companyId, saleId, -s.paid_amount, s.payment_method || 'Efectivo', stamp());
    db.prepare("UPDATE sales SET status = 'devuelta' WHERE id = ?").run(saleId);
  })();
  return getSale(companyId, saleId);
}

export function registerPayment(companyId, saleId, { amount, method }) {
  const db = getDb();
  const s = getSale(companyId, saleId);
  const pending = round(s.total - s.paid_amount);
  const value = round(Math.min(+amount || pending, pending));
  if (!(value > 0)) throw new HttpError(409, 'Esta venta no tiene saldo pendiente.');
  db.transaction(() => {
    db.prepare('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(companyId, saleId, value, method || 'Efectivo', stamp());
    db.prepare('UPDATE sales SET paid_amount = paid_amount + ? WHERE id = ?').run(value, saleId);
    markStep(db, companyId, 4);
  })();
  return getSale(companyId, saleId);
}

export function receivables(companyId) {
  return getDb().prepare(`SELECT s.id, s.total, s.paid_amount, s.total - s.paid_amount AS pending, s.due_date, s.created_at,
      c.id AS customer_id, c.name AS customer_name, c.credit_limit, c.is_contractor
    FROM sales s JOIN customers c ON c.id = s.customer_id
    WHERE s.company_id = ? AND s.kind = 'venta' AND s.status = 'confirmada' AND s.total - s.paid_amount > 0.004
    ORDER BY s.due_date`).all(companyId);
}

/** Abono de un cliente: se aplica a sus ventas a crédito, de la más antigua a la más nueva. */
export function payCustomer(companyId, customerId, { amount, method }) {
  const db = getDb();
  const open = receivables(companyId).filter((r) => r.customer_id === +customerId)
    .sort((a, b) => (a.due_date || '').localeCompare(b.due_date || '') || a.id - b.id);
  const owed = round(open.reduce((t, r) => t + r.pending, 0));
  if (!open.length) throw new HttpError(409, 'Este cliente no tiene saldo pendiente.');
  let left = round(Math.min(+amount || 0, owed));
  if (!(left > 0)) throw new HttpError(400, 'Escribe el monto del abono.');
  const applied = [];
  db.transaction(() => {
    const ins = db.prepare('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)');
    const upd = db.prepare('UPDATE sales SET paid_amount = paid_amount + ? WHERE id = ?');
    for (const r of open) {
      if (left <= 0) break;
      const v = round(Math.min(left, r.pending));
      ins.run(companyId, r.id, v, method || 'Efectivo', stamp());
      upd.run(v, r.id);
      applied.push({ sale_id: r.id, amount: v, settled: v >= round(r.pending) });
      left = round(left - v);
    }
    markStep(db, companyId, 4);
  })();
  return { applied, paid: round(applied.reduce((t, a) => t + a.amount, 0)), balance: round(owed - applied.reduce((t, a) => t + a.amount, 0)) };
}

/** Últimos abonos recibidos sobre ventas a crédito. */
export function creditPayments(companyId, limit = 12) {
  return getDb().prepare(`SELECT p.id, p.amount, p.method, p.created_at, p.sale_id, c.name AS customer_name, c.id AS customer_id
    FROM payments p JOIN sales s ON s.id = p.sale_id JOIN customers c ON c.id = s.customer_id
    WHERE p.company_id = ? AND s.on_credit = 1 AND p.amount > 0 ORDER BY p.created_at DESC, p.id DESC LIMIT ?`).all(companyId, limit);
}

// ---------- Caja ----------

export function cashStatus(companyId) {
  const db = getDb();
  const open = db.prepare('SELECT * FROM cash_sessions WHERE company_id = ? AND closed_at IS NULL ORDER BY id DESC LIMIT 1').get(companyId);
  const history = db.prepare('SELECT * FROM cash_sessions WHERE company_id = ? AND closed_at IS NOT NULL ORDER BY id DESC LIMIT 6').all(companyId)
    .map((s) => ({ ...s, ...cashTotals(companyId, s.opened_at, s.closed_at) }));
  return { open: open ? { ...open, ...cashTotals(companyId, open.opened_at, stamp()) } : null, history };
}

function cashTotals(companyId, from, to) {
  const rows = getDb().prepare(`SELECT method, SUM(amount) AS total, COUNT(*) AS count FROM payments
    WHERE company_id = ? AND created_at BETWEEN ? AND ? GROUP BY method`).all(companyId, from, to);
  const cash = rows.find((r) => r.method === 'Efectivo')?.total || 0;
  return { by_method: rows, cash_sales: round(cash) };
}

export function openCash(companyId, amount) {
  const db = getDb();
  if (cashStatus(companyId).open) throw new HttpError(409, 'Ya hay una caja abierta.');
  db.prepare('INSERT INTO cash_sessions (company_id, opened_at, opening_amount) VALUES (?, ?, ?)').run(companyId, stamp(), +amount || 0);
  return cashStatus(companyId);
}

export function closeCash(companyId, counted) {
  const db = getDb();
  const { open } = cashStatus(companyId);
  if (!open) throw new HttpError(409, 'No hay una caja abierta.');
  db.prepare('UPDATE cash_sessions SET closed_at = ?, counted_amount = ? WHERE id = ?').run(stamp(), +counted || 0, open.id);
  return cashStatus(companyId);
}

// ---------- Sucursales, usuarios, descubrimiento ----------

export function listBranches(companyId) {
  return getDb().prepare('SELECT * FROM branches WHERE company_id = ? ORDER BY id').all(companyId);
}
export function createBranch(companyId, { name, kind }) {
  if (!name) throw new HttpError(400, 'La sucursal necesita un nombre.');
  getDb().prepare('INSERT INTO branches (company_id, name, kind) VALUES (?, ?, ?)').run(companyId, name, kind || 'Tienda');
  return listBranches(companyId);
}

export function listUsers(companyId) {
  return getDb().prepare('SELECT * FROM users WHERE company_id = ? ORDER BY id').all(companyId);
}
export function createUser(companyId, { name, role }) {
  if (!name || !ROLE_ACCESS[role]) throw new HttpError(400, 'El usuario necesita nombre y un rol válido.');
  getDb().prepare('INSERT INTO users (company_id, name, role) VALUES (?, ?, ?)').run(companyId, name, role);
  return listUsers(companyId);
}

export function getDiscovery(companyId) {
  return getDb().prepare(`SELECT q.key, q.question, q.hint, q.options, COALESCE(a.answer, '') AS answer FROM discovery_questions q
    LEFT JOIN discovery_answers a ON a.question_key = q.key AND a.company_id = ? ORDER BY q.sort`).all(companyId)
    .map((q) => ({ ...q, options: JSON.parse(q.options || '[]') }));
}
export function saveDiscovery(companyId, answers) {
  const db = getDb();
  const up = db.prepare(`INSERT INTO discovery_answers (company_id, question_key, answer) VALUES (?, ?, ?)
    ON CONFLICT (company_id, question_key) DO UPDATE SET answer = excluded.answer`);
  db.transaction(() => Object.entries(answers || {}).forEach(([k, v]) => up.run(companyId, k, String(v))))();
  return getDiscovery(companyId);
}

// ---------- Reportes ----------

export function report(companyId) {
  const db = getDb();
  const company = getCompany(companyId);
  const t = today();
  const sales = "s.company_id = @id AND s.kind = 'venta' AND s.status = 'confirmada'";

  const todayRow = db.prepare(`SELECT COUNT(*) AS count, COALESCE(SUM(total), 0) AS total FROM sales s WHERE ${sales} AND date(created_at) = @t`)
    .get({ id: companyId, t });

  const days = db.prepare(`SELECT date(created_at) AS day, COUNT(*) AS count, ROUND(SUM(total), 2) AS total FROM sales s
    WHERE ${sales} AND date(created_at) >= date(@t, '-13 days') GROUP BY day ORDER BY day`).all({ id: companyId, t });
  const series = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 13 + i);
    const key = stamp(d).slice(0, 10);
    return days.find((x) => x.day === key) || { day: key, count: 0, total: 0 };
  });

  const margin = db.prepare(`SELECT COALESCE(SUM(i.qty * i.price), 0) AS revenue, COALESCE(SUM(i.qty * i.cost), 0) AS cost
    FROM sale_items i JOIN sales s ON s.id = i.sale_id WHERE ${sales} AND date(s.created_at) >= date(@t, '-13 days')`).get({ id: companyId, t });

  const top = db.prepare(`SELECT p.name, p.unit, ROUND(SUM(i.qty), 1) AS qty, ROUND(SUM(i.qty * i.price), 2) AS revenue,
      ROUND(SUM(i.qty * (i.price - i.cost)), 2) AS profit
    FROM sale_items i JOIN sales s ON s.id = i.sale_id JOIN products p ON p.id = i.product_id
    WHERE ${sales} AND date(s.created_at) >= date(@t, '-13 days') GROUP BY p.id ORDER BY revenue DESC LIMIT 6`).all({ id: companyId, t });

  const byMethod = db.prepare(`SELECT method, ROUND(SUM(amount), 2) AS total FROM payments
    WHERE company_id = ? AND date(created_at) >= date(?, '-13 days') GROUP BY method ORDER BY total DESC`).all(companyId, t);

  const lowStock = db.prepare('SELECT id, name, unit, stock, min_stock FROM products WHERE company_id = ? AND stock <= min_stock ORDER BY stock / MAX(min_stock, 1)')
    .all(companyId);
  const expiring = company.modules.includes('lotes')
    ? db.prepare(`SELECT id, name, lot, expiry, stock, unit, CAST(julianday(expiry) - julianday(?) AS INTEGER) AS days_left FROM products
        WHERE company_id = ? AND expiry IS NOT NULL AND julianday(expiry) - julianday(?) <= ? ORDER BY expiry`).all(t, companyId, t, company.alert_expiry_days)
    : [];
  const recv = receivables(companyId);
  const inventoryValue = db.prepare('SELECT ROUND(SUM(stock * cost), 2) AS cost, ROUND(SUM(stock * price), 2) AS retail FROM products WHERE company_id = ?').get(companyId);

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
