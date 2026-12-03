// Migración 001_schema. El SQL vive aquí para que viaje dentro de la función de Vercel.
export default `
-- Esquema base de Preview Koda.
-- Catálogo (módulos, sectores, preguntas) + datos de cada empresa en preview.

CREATE TABLE modules (
  key         TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  tier        TEXT NOT NULL CHECK (tier IN ('base', 'opcional')),
  summary     TEXT NOT NULL,
  applies_to  TEXT,             -- cuándo conviene (solo módulos opcionales)
  sort        INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE sectors (
  key              TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  tagline          TEXT NOT NULL,
  default_modules  TEXT NOT NULL DEFAULT '[]',  -- JSON: módulos opcionales sugeridos
  particularities  TEXT NOT NULL DEFAULT '[]',  -- JSON: lo que cambia en este sector
  units            TEXT NOT NULL DEFAULT '[]',  -- JSON: unidades de venta típicas
  sale_unit        TEXT,
  own_control      TEXT,
  special_record   TEXT,
  key_document     TEXT,
  sort             INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE discovery_questions (
  key       TEXT PRIMARY KEY,
  question  TEXT NOT NULL,
  hint      TEXT,
  sort      INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE companies (
  id                  INTEGER PRIMARY KEY,
  name                TEXT NOT NULL,
  sector_key          TEXT NOT NULL REFERENCES sectors(key),
  contact_name        TEXT,
  country             TEXT NOT NULL DEFAULT 'Venezuela',
  city                TEXT,
  currency            TEXT NOT NULL DEFAULT 'USD',
  currency_symbol     TEXT NOT NULL DEFAULT '$',
  secondary_currency  TEXT,           -- p. ej. 'Bs.'
  exchange_rate       REAL,           -- unidades de moneda secundaria por 1 de la principal
  exchange_source     TEXT,           -- cómo se actualiza la tasa
  tax_name            TEXT NOT NULL DEFAULT 'IVA',
  tax_rate            REAL NOT NULL DEFAULT 16,
  receipt_format      TEXT NOT NULL DEFAULT 'Nota de entrega',
  payment_methods     TEXT NOT NULL DEFAULT '[]',
  units               TEXT NOT NULL DEFAULT '[]',
  price_lists         TEXT NOT NULL DEFAULT '[]',
  branches            INTEGER NOT NULL DEFAULT 1,
  registers           INTEGER NOT NULL DEFAULT 1,
  seats               INTEGER NOT NULL DEFAULT 3,
  alert_low_stock     INTEGER NOT NULL DEFAULT 1,
  alert_expiry_days   INTEGER NOT NULL DEFAULT 60,
  alert_overdue_days  INTEGER NOT NULL DEFAULT 15,
  brand_color         TEXT NOT NULL DEFAULT '#0D274F',
  notes               TEXT,
  created_at          TEXT NOT NULL,
  updated_at          TEXT NOT NULL
);

CREATE TABLE company_modules (
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  module_key  TEXT NOT NULL REFERENCES modules(key),
  enabled     INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (company_id, module_key)
);

CREATE TABLE branches (
  id          INTEGER PRIMARY KEY,
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  kind        TEXT NOT NULL DEFAULT 'Tienda'
);

CREATE TABLE products (
  id               INTEGER PRIMARY KEY,
  company_id       INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  sku              TEXT NOT NULL,
  name             TEXT NOT NULL,
  category         TEXT NOT NULL,
  unit             TEXT NOT NULL DEFAULT 'unidad',
  cost             REAL NOT NULL,
  price            REAL NOT NULL,
  wholesale_price  REAL,
  stock            REAL NOT NULL DEFAULT 0,
  min_stock        REAL NOT NULL DEFAULT 0,
  lot              TEXT,
  expiry           TEXT,
  location         TEXT,
  requires_rx      INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_products_company ON products(company_id);

CREATE TABLE stock_moves (
  id          INTEGER PRIMARY KEY,
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  product_id  INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  kind        TEXT NOT NULL CHECK (kind IN ('entrada', 'salida', 'ajuste', 'devolucion')),
  qty         REAL NOT NULL,
  ref         TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX idx_moves_product ON stock_moves(product_id);

CREATE TABLE suppliers (
  id          INTEGER PRIMARY KEY,
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  contact     TEXT,
  phone       TEXT,
  email       TEXT
);

CREATE TABLE customers (
  id             INTEGER PRIMARY KEY,
  company_id     INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  phone          TEXT,
  email          TEXT,
  notes          TEXT,
  credit_limit   REAL NOT NULL DEFAULT 0,
  price_list     TEXT NOT NULL DEFAULT 'Público',
  is_contractor  INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL
);

CREATE TABLE purchases (
  id           INTEGER PRIMARY KEY,
  company_id   INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  supplier_id  INTEGER REFERENCES suppliers(id),
  status       TEXT NOT NULL CHECK (status IN ('ordenada', 'recibida')),
  total        REAL NOT NULL DEFAULT 0,
  created_at   TEXT NOT NULL,
  received_at  TEXT
);

CREATE TABLE purchase_items (
  id           INTEGER PRIMARY KEY,
  purchase_id  INTEGER NOT NULL REFERENCES purchases(id) ON DELETE CASCADE,
  product_id   INTEGER NOT NULL REFERENCES products(id),
  qty          REAL NOT NULL,
  cost         REAL NOT NULL
);

CREATE TABLE sales (
  id              INTEGER PRIMARY KEY,
  company_id      INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  customer_id     INTEGER REFERENCES customers(id),
  kind            TEXT NOT NULL CHECK (kind IN ('venta', 'cotizacion')),
  status          TEXT NOT NULL CHECK (status IN ('cotizada', 'convertida', 'confirmada', 'devuelta')),
  subtotal        REAL NOT NULL,
  discount        REAL NOT NULL DEFAULT 0,
  tax             REAL NOT NULL DEFAULT 0,
  total           REAL NOT NULL,
  paid_amount     REAL NOT NULL DEFAULT 0,
  payment_method  TEXT,
  on_credit       INTEGER NOT NULL DEFAULT 0,
  due_date        TEXT,
  quote_id        INTEGER REFERENCES sales(id),
  rx_reference    TEXT,
  created_at      TEXT NOT NULL
);
CREATE INDEX idx_sales_company ON sales(company_id, created_at);

CREATE TABLE sale_items (
  id          INTEGER PRIMARY KEY,
  sale_id     INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id  INTEGER NOT NULL REFERENCES products(id),
  qty         REAL NOT NULL,
  price       REAL NOT NULL,
  cost        REAL NOT NULL
);

CREATE TABLE payments (
  id          INTEGER PRIMARY KEY,
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  sale_id     INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  amount      REAL NOT NULL,
  method      TEXT NOT NULL,
  created_at  TEXT NOT NULL
);

CREATE TABLE users (
  id          INTEGER PRIMARY KEY,
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  role        TEXT NOT NULL,
  email       TEXT
);

CREATE TABLE cash_sessions (
  id               INTEGER PRIMARY KEY,
  company_id       INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  opened_at        TEXT NOT NULL,
  closed_at        TEXT,
  opening_amount   REAL NOT NULL DEFAULT 0,
  counted_amount   REAL
);

CREATE TABLE discovery_answers (
  company_id    INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  question_key  TEXT NOT NULL REFERENCES discovery_questions(key),
  answer        TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (company_id, question_key)
);

-- Recorrido de la demo: 1 Compra, 2 Inventario, 3 Venta, 4 Cobro, 5 Reporte.
CREATE TABLE demo_progress (
  company_id  INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  step        INTEGER NOT NULL CHECK (step BETWEEN 1 AND 5),
  done_at     TEXT NOT NULL,
  PRIMARY KEY (company_id, step)
);
`;
