// Datos de ejemplo por sector. Cada empresa nueva arranca con un negocio ficticio
// completo para que la demo funcione de inmediato, sin depender de un cliente real.

// [sku, nombre, categoría, unidad, costo, precio, existencia, mínimo, extra]
const CATALOGS = {
  farmacia: [
    ['FAR-001', 'Acetaminofén 500 mg x 20 tabletas', 'Analgésicos', 'caja', 1.1, 2.2, 140, 40, { lot: 'L2391', expiryDays: 420 }],
    ['FAR-002', 'Ibuprofeno 400 mg x 10 tabletas', 'Analgésicos', 'blíster', 0.9, 1.8, 18, 30, { lot: 'L2207', expiryDays: 45 }],
    ['FAR-003', 'Amoxicilina 500 mg x 21 cápsulas', 'Antibióticos', 'caja', 3.4, 6.9, 36, 15, { lot: 'A1180', expiryDays: 300, rx: 1 }],
    ['FAR-004', 'Loratadina 10 mg x 10 tabletas', 'Antialérgicos', 'caja', 1.3, 2.9, 64, 20, { lot: 'L3012', expiryDays: 25 }],
    ['FAR-005', 'Omeprazol 20 mg x 14 cápsulas', 'Gastro', 'caja', 1.6, 3.5, 52, 20, { lot: 'O8821', expiryDays: 510 }],
    ['FAR-006', 'Losartán 50 mg x 30 tabletas', 'Cardiovascular', 'caja', 2.8, 5.6, 9, 12, { lot: 'C5510', expiryDays: 380, rx: 1 }],
    ['FAR-007', 'Metformina 850 mg x 30 tabletas', 'Diabetes', 'caja', 2.2, 4.6, 41, 15, { lot: 'M2044', expiryDays: 270, rx: 1 }],
    ['FAR-008', 'Suero oral sabor naranja 500 ml', 'Hidratación', 'frasco', 0.8, 1.9, 75, 25, { lot: 'S0098', expiryDays: 160 }],
    ['FAR-009', 'Vitamina C 1 g efervescente x 10', 'Vitaminas', 'unidad', 1.9, 4.2, 33, 10, { lot: 'V7712', expiryDays: 55 }],
    ['FAR-010', 'Alcohol isopropílico 250 ml', 'Cuidado personal', 'frasco', 0.7, 1.6, 90, 20, { lot: 'I3301', expiryDays: 700 }],
    ['FAR-011', 'Protector solar FPS 50 120 ml', 'Cuidado personal', 'unidad', 6.5, 12.9, 14, 6, { lot: 'P9020', expiryDays: 230 }],
    ['FAR-012', 'Termómetro digital', 'Equipos', 'unidad', 3.1, 6.5, 22, 5, {}],
  ],
  ferreteria: [
    ['FER-001', 'Cemento gris 42,5 kg', 'Construcción', 'bolsa', 6.2, 8.9, 220, 60, { location: 'Patio A' }],
    ['FER-002', 'Cabilla 1/2" x 6 m', 'Construcción', 'pieza', 5.1, 7.4, 140, 40, { location: 'Patio B' }],
    ['FER-003', 'Cable THW calibre 12', 'Electricidad', 'metro', 0.38, 0.75, 900, 200, { location: 'Pasillo 3' }],
    ['FER-004', 'Tubo PVC 1/2" x 3 m', 'Plomería', 'pieza', 1.4, 2.6, 85, 30, { location: 'Pasillo 5' }],
    ['FER-005', 'Clavo de acero 2"', 'Fijación', 'kilo', 1.6, 2.9, 64, 25, { location: 'Pasillo 1' }],
    ['FER-006', 'Pintura de caucho blanca', 'Pintura', 'galón', 9.5, 15.9, 18, 20, { location: 'Pasillo 7' }],
    ['FER-007', 'Taladro percutor 650 W', 'Herramientas', 'pieza', 38, 62, 7, 4, { location: 'Vitrina' }],
    ['FER-008', 'Cinta métrica 5 m', 'Herramientas', 'pieza', 2.1, 4.5, 46, 15, { location: 'Mostrador' }],
    ['FER-009', 'Bloque de arcilla 15 cm', 'Construcción', 'pieza', 0.42, 0.68, 3200, 800, { location: 'Patio A' }],
    ['FER-010', 'Arena lavada', 'Construcción', 'bolsa', 1.2, 2.3, 110, 40, { location: 'Patio C' }],
    ['FER-011', 'Llave de paso 1/2"', 'Plomería', 'pieza', 3.3, 6.2, 12, 15, { location: 'Pasillo 5' }],
    ['FER-012', 'Malla electrosoldada', 'Construcción', 'metro', 2.7, 4.6, 260, 80, { location: 'Patio B' }],
  ],
  minimarket: [
    ['MIN-001', 'Harina de maíz precocida 1 kg', 'Víveres', 'paquete', 0.95, 1.35, 240, 80, { lot: 'H118', expiryDays: 190 }],
    ['MIN-002', 'Arroz blanco 1 kg', 'Víveres', 'paquete', 1.05, 1.5, 180, 60, { lot: 'R220', expiryDays: 320 }],
    ['MIN-003', 'Aceite de maíz 1 l', 'Víveres', 'unidad', 2.6, 3.7, 70, 30, { lot: 'A331', expiryDays: 260 }],
    ['MIN-004', 'Café molido 250 g', 'Víveres', 'paquete', 2.3, 3.4, 55, 20, { lot: 'C410', expiryDays: 140 }],
    ['MIN-005', 'Queso blanco', 'Charcutería', 'kilo', 4.8, 7.2, 22, 10, { lot: 'Q019', expiryDays: 9 }],
    ['MIN-006', 'Jamón de pierna', 'Charcutería', 'kilo', 6.9, 10.5, 14, 8, { lot: 'J077', expiryDays: 12 }],
    ['MIN-007', 'Refresco de cola 2 l', 'Bebidas', 'unidad', 1.3, 2.1, 96, 36, { lot: 'B551', expiryDays: 120 }],
    ['MIN-008', 'Agua mineral 1,5 l', 'Bebidas', 'unidad', 0.55, 1.0, 130, 48, { lot: 'W102', expiryDays: 400 }],
    ['MIN-009', 'Pan de sándwich', 'Panadería', 'paquete', 1.4, 2.2, 16, 20, { lot: 'P333', expiryDays: 5 }],
    ['MIN-010', 'Detergente en polvo 1 kg', 'Limpieza', 'paquete', 2.1, 3.3, 48, 15, {}],
    ['MIN-011', 'Papel higiénico x 4', 'Limpieza', 'paquete', 1.7, 2.6, 60, 24, {}],
    ['MIN-012', 'Huevos x 30', 'Víveres', 'caja', 3.9, 5.6, 25, 10, { lot: 'E900', expiryDays: 18 }],
  ],
  moda: [
    ['MOD-001', 'Franela básica algodón · M · Negro', 'Franelas', 'unidad', 4.5, 12, 34, 10, { location: 'Tienda Centro' }],
    ['MOD-002', 'Franela básica algodón · L · Blanco', 'Franelas', 'unidad', 4.5, 12, 8, 10, { location: 'Tienda Centro' }],
    ['MOD-003', 'Jean slim · 32 · Azul oscuro', 'Pantalones', 'unidad', 11, 29, 21, 8, { location: 'Tienda Centro' }],
    ['MOD-004', 'Jean slim · 34 · Azul claro', 'Pantalones', 'unidad', 11, 29, 15, 8, { location: 'Tienda Este' }],
    ['MOD-005', 'Vestido lino · S · Arena', 'Vestidos', 'unidad', 14, 38, 11, 5, { location: 'Tienda Este' }],
    ['MOD-006', 'Camisa oxford · M · Celeste', 'Camisas', 'unidad', 9, 24, 19, 6, { location: 'Tienda Centro' }],
    ['MOD-007', 'Zapato deportivo · 41 · Blanco', 'Calzado', 'par', 18, 45, 9, 6, { location: 'Tienda Centro' }],
    ['MOD-008', 'Zapato deportivo · 38 · Negro', 'Calzado', 'par', 18, 45, 4, 6, { location: 'Tienda Este' }],
    ['MOD-009', 'Gorra bordada', 'Accesorios', 'unidad', 3.2, 10, 40, 10, { location: 'Tienda Centro' }],
    ['MOD-010', 'Cinturón de cuero · Marrón', 'Accesorios', 'unidad', 6, 18, 17, 5, { location: 'Tienda Este' }],
    ['MOD-011', 'Chaqueta de jean · M', 'Chaquetas', 'unidad', 16, 42, 6, 4, { location: 'Tienda Centro' }],
    ['MOD-012', 'Medias deportivas x 3', 'Accesorios', 'paquete', 2.4, 7.5, 55, 15, { location: 'Tienda Este' }],
  ],
  general: [
    ['GEN-001', 'Producto estrella A', 'Línea principal', 'unidad', 4, 7.5, 80, 20, {}],
    ['GEN-002', 'Producto estrella B', 'Línea principal', 'unidad', 6, 10.9, 45, 20, {}],
    ['GEN-003', 'Repuesto estándar', 'Repuestos', 'unidad', 1.5, 3.2, 120, 30, {}],
    ['GEN-004', 'Kit de mantenimiento', 'Repuestos', 'caja', 9, 16, 12, 10, {}],
    ['GEN-005', 'Accesorio premium', 'Accesorios', 'unidad', 12, 24, 15, 5, {}],
    ['GEN-006', 'Accesorio básico', 'Accesorios', 'unidad', 2, 4.5, 60, 15, {}],
    ['GEN-007', 'Consumible x 12', 'Consumibles', 'caja', 3.2, 6, 40, 12, {}],
    ['GEN-008', 'Consumible x 50', 'Consumibles', 'caja', 11, 19.5, 7, 8, {}],
  ],
};

const SUPPLIERS = {
  farmacia: [['Droguería Nacional', 'Carla Méndez', '0212-555-0141'], ['Distribuidora Salud Total', 'Luis Pérez', '0414-555-2210']],
  ferreteria: [['Cementos del Valle', 'Ramón Ortiz', '0212-555-0907'], ['Aceros y Perfiles C.A.', 'Diana Rojas', '0424-555-3318'], ['Eléctricos Unidos', 'Pedro Gil', '0412-555-7781']],
  minimarket: [['Alimentos La Granja', 'Rosa Díaz', '0212-555-4410'], ['Bebidas del Centro', 'Mario Silva', '0414-555-1188']],
  moda: [['Textiles Andinos', 'Sofía Ramos', '0212-555-6620'], ['Calzados Primera', 'Jorge León', '0424-555-0072']],
  general: [['Proveedor principal', 'Ana Torres', '0212-555-0001']],
};

// [nombre, teléfono, notas, límite de crédito, lista de precios, contratista]
const CUSTOMERS = {
  farmacia: [
    ['María González', '0414-555-1020', 'Tratamiento mensual de losartán.', 0, 'Público', 0],
    ['José Hernández', '0412-555-3344', 'Prefiere pagar con pago móvil.', 0, 'Público', 0],
    ['Clínica San Rafael', '0212-555-7788', 'Compra suministros cada quincena.', 400, 'Mayorista', 0],
  ],
  ferreteria: [
    ['Constructora Ávila', '0212-555-8899', 'Obra en Los Palos Grandes. Retira en patio.', 2500, 'Contratista', 1],
    ['Ing. Pedro Salazar', '0414-555-6677', 'Contratista independiente, remodelaciones.', 800, 'Contratista', 1],
    ['Laura Méndez', '0424-555-2211', 'Cliente de mostrador.', 0, 'Público', 0],
  ],
  minimarket: [
    ['Carmen Ruiz', '0414-555-9001', 'Vecina, compra diario.', 0, 'Público', 0],
    ['Panadería La Esquina', '0212-555-3030', 'Compra queso y jamón al mayor.', 150, 'Mayorista', 0],
  ],
  moda: [
    ['Valentina Castro', '0414-555-1212', 'Talla S, le gustan los colores tierra.', 0, 'Público', 0],
    ['Andrea Morales', '0412-555-4545', 'Cliente frecuente, avisar nuevas colecciones.', 0, 'Público', 0],
  ],
  general: [['Cliente frecuente', '0414-555-0000', 'Cliente de ejemplo.', 0, 'Público', 0]],
};

const BRANCHES = {
  farmacia: [['Farmacia principal', 'Tienda']],
  ferreteria: [['Tienda y mostrador', 'Tienda'], ['Patio de materiales', 'Almacén']],
  minimarket: [['Local principal', 'Tienda']],
  moda: [['Tienda Centro', 'Tienda'], ['Tienda Este', 'Tienda'], ['Depósito', 'Almacén']],
  general: [['Local principal', 'Tienda']],
};

const SECTOR_DEFAULTS = {
  farmacia: { payment_methods: ['Efectivo', 'Tarjeta de débito', 'Pago móvil', 'Zelle'], price_lists: ['Público', 'Mayorista'], brand_color: '#127C6B', receipt_format: 'Factura fiscal' },
  ferreteria: { payment_methods: ['Efectivo', 'Transferencia', 'Pago móvil', 'Crédito'], price_lists: ['Público', 'Mayorista', 'Contratista'], brand_color: '#B4471A', receipt_format: 'Factura fiscal' },
  minimarket: { payment_methods: ['Efectivo', 'Tarjeta de débito', 'Pago móvil'], price_lists: ['Público', 'Mayorista'], brand_color: '#1F7A3A', receipt_format: 'Ticket' },
  moda: { payment_methods: ['Efectivo', 'Tarjeta de crédito', 'Zelle', 'Pago móvil'], price_lists: ['Público'], brand_color: '#6B2E5F', receipt_format: 'Factura fiscal' },
  general: { payment_methods: ['Efectivo', 'Transferencia'], price_lists: ['Público'], brand_color: '#0D274F', receipt_format: 'Nota de entrega' },
};

const USERS = [
  ['Dueño', 'Dueño'],
  ['Administración', 'Administrador'],
  ['Caja 1', 'Cajero'],
  ['Almacén', 'Almacén'],
];

export function sectorDefaults(sectorKey) {
  return SECTOR_DEFAULTS[sectorKey] || SECTOR_DEFAULTS.general;
}

/** Pseudoaleatorio determinista para que cada empresa tenga datos estables. */
function rng(seed) {
  let s = seed % 2147483647 || 7;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const pad = (n) => String(n).padStart(2, '0');
export function stamp(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
const day = (d) => stamp(d).slice(0, 10);

/** Inserta el negocio de ejemplo completo para una empresa recién creada. */
export function seedCompanyData(db, companyId, sectorKey, { firstName = 'Dueño' } = {}) {
  const key = CATALOGS[sectorKey] ? sectorKey : 'general';
  const rand = rng(companyId * 9973);
  const now = new Date();

  const insBranch = db.prepare('INSERT INTO branches (company_id, name, kind) VALUES (?, ?, ?)');
  BRANCHES[key].forEach(([n, k]) => insBranch.run(companyId, n, k));

  const insUser = db.prepare('INSERT INTO users (company_id, name, role) VALUES (?, ?, ?)');
  USERS.forEach(([n, r], i) => insUser.run(companyId, i === 0 ? firstName : n, r));

  const insSupplier = db.prepare('INSERT INTO suppliers (company_id, name, contact, phone, email) VALUES (?, ?, ?, ?, ?)');
  const supplierIds = SUPPLIERS[key].map(([n, c, p]) =>
    insSupplier.run(companyId, n, c, p, `${n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')}@correo.com`).lastInsertRowid);

  const created = stamp(new Date(now.getTime() - 40 * 864e5));
  const insCustomer = db.prepare(`INSERT INTO customers (company_id, name, phone, notes, credit_limit, price_list, is_contractor, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const customerIds = CUSTOMERS[key].map(([n, p, notes, lim, pl, c]) =>
    insCustomer.run(companyId, n, p, notes, lim, pl, c, created).lastInsertRowid);

  const insProduct = db.prepare(`INSERT INTO products
    (company_id, sku, name, category, unit, cost, price, wholesale_price, stock, min_stock, lot, expiry, location, requires_rx)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const products = CATALOGS[key].map(([sku, name, cat, unit, cost, price, stock, min, x]) => {
    const expiry = x.expiryDays ? day(new Date(now.getTime() + x.expiryDays * 864e5)) : null;
    const id = insProduct.run(companyId, sku, name, cat, unit, cost, price, +(price * 0.88).toFixed(2),
      stock, min, x.lot || null, expiry, x.location || null, x.rx || 0).lastInsertRowid;
    return { id, cost, price, unit };
  });

  // Una compra ya recibida (historial) y una orden pendiente lista para la demo.
  const insPurchase = db.prepare(`INSERT INTO purchases (company_id, supplier_id, status, total, created_at, received_at, invoice_number, invoice_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
  const invoiceNo = () => String(4800 + Math.floor(rand() * 9000)).padStart(6, '0');
  const insPItem = db.prepare('INSERT INTO purchase_items (purchase_id, product_id, qty, cost) VALUES (?, ?, ?, ?)');
  const pastLines = products.slice(0, 4).map((p) => ({ p, qty: 20 }));
  const pastTotal = pastLines.reduce((t, l) => t + l.qty * l.p.cost, 0);
  const pastDate = stamp(new Date(now.getTime() - 12 * 864e5));
  const pastId = insPurchase.run(companyId, supplierIds[0], 'recibida', pastTotal, pastDate, pastDate, invoiceNo(), pastDate.slice(0, 10)).lastInsertRowid;
  pastLines.forEach((l) => insPItem.run(pastId, l.p.id, l.qty, l.p.cost));

  const lowStock = db.prepare('SELECT id, cost, min_stock FROM products WHERE company_id = ? AND stock <= min_stock').all(companyId);
  const pending = (lowStock.length ? lowStock : products.slice(0, 2)).slice(0, 3);
  const pendingLines = pending.map((p) => ({ id: p.id, cost: p.cost, qty: Math.max(10, Math.ceil((p.min_stock || 10) * 1.5)) }));
  const pendingId = insPurchase.run(companyId, supplierIds[supplierIds.length - 1], 'ordenada',
    pendingLines.reduce((t, l) => t + l.qty * l.cost, 0), stamp(new Date(now.getTime() - 864e5)), null, invoiceNo(), day(new Date(now.getTime() - 864e5))).lastInsertRowid;
  pendingLines.forEach((l) => insPItem.run(pendingId, l.id, l.qty, l.cost));

  // Ventas de los últimos 14 días, para que los reportes tengan historia.
  const company = db.prepare('SELECT tax_rate, payment_methods FROM companies WHERE id = ?').get(companyId);
  const methods = JSON.parse(company.payment_methods).filter((m) => m !== 'Crédito');
  const insSale = db.prepare(`INSERT INTO sales (company_id, customer_id, kind, status, subtotal, discount, tax, total, paid_amount,
    payment_method, on_credit, due_date, created_at) VALUES (?, ?, 'venta', 'confirmada', ?, 0, ?, ?, ?, ?, ?, ?, ?)`);
  const insSItem = db.prepare('INSERT INTO sale_items (sale_id, product_id, qty, price, cost) VALUES (?, ?, ?, ?, ?)');
  const insPay = db.prepare('INSERT INTO payments (company_id, sale_id, amount, method, created_at) VALUES (?, ?, ?, ?, ?)');

  for (let d = 14; d >= 1; d--) {
    const weekday = new Date(now.getTime() - d * 864e5).getDay();
    const count = 3 + Math.floor(rand() * 5) + (weekday === 6 ? 3 : 0) - (weekday === 0 ? 2 : 0);
    for (let i = 0; i < count; i++) {
      const at = new Date(now.getTime() - d * 864e5);
      at.setHours(8 + Math.floor(rand() * 10), Math.floor(rand() * 60), 0);
      const lines = Array.from({ length: 1 + Math.floor(rand() * 3) }, () => {
        const p = products[Math.floor(rand() * products.length)];
        const fractional = ['metro', 'kilo'].includes(p.unit);
        const qty = fractional ? +(1 + rand() * 8).toFixed(1) : 1 + Math.floor(rand() * 3);
        return { p, qty };
      });
      const subtotal = lines.reduce((t, l) => t + l.qty * l.p.price, 0);
      const tax = subtotal * company.tax_rate / 100;
      const total = +(subtotal + tax).toFixed(2);
      const onCredit = key === 'ferreteria' && customerIds.length && rand() < 0.12;
      const customer = onCredit ? customerIds[0] : (rand() < 0.35 ? customerIds[Math.floor(rand() * customerIds.length)] : null);
      const method = onCredit ? 'Crédito' : methods[Math.floor(rand() * methods.length)];
      const due = onCredit ? day(new Date(at.getTime() + 15 * 864e5)) : null;
      const sid = insSale.run(companyId, customer, +subtotal.toFixed(2), +tax.toFixed(2), total,
        onCredit ? 0 : total, method, onCredit ? 1 : 0, due, stamp(at)).lastInsertRowid;
      lines.forEach((l) => insSItem.run(sid, l.p.id, l.qty, l.p.price, l.p.cost));
      if (!onCredit) insPay.run(companyId, sid, total, method, stamp(at));
    }
  }
}
