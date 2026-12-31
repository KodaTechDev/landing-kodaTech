// Base de datos de Preview Koda: Postgres (Neon) con migraciones numeradas.
// La conexión sale de DATABASE_URL: en Vercel es una variable de entorno; en local, .env.local.
import pg from 'pg';
import { AsyncLocalStorage } from 'node:async_hooks';
import m001 from './migrations/001_schema.js';
import m002 from './migrations/002_catalog.js';
import m003 from './migrations/003_simplify.js';
import m004 from './migrations/004_invoices.js';
import m005 from './migrations/005_cascade_company.js';

const MIGRATIONS = [
  ['001_schema.sql', m001],
  ['002_catalog.sql', m002],
  ['003_simplify.sql', m003],
  ['004_invoices.sql', m004],
  ['005_cascade_company.sql', m005],
];

// COUNT(*) llega como bigint y ROUND() como numeric: los dos se devuelven como número de JS.
pg.types.setTypeParser(20, (v) => parseInt(v, 10));
pg.types.setTypeParser(1700, (v) => parseFloat(v));

let pool;
// Conexión de la transacción en curso: las funciones anidadas la reutilizan sin pasarla a mano.
const current = new AsyncLocalStorage();

function getPool() {
  if (pool) return pool;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL: la conexión a Postgres de Preview Koda.');
  pool = new pg.Pool({
    // Neon pide SSL; verify-full es lo que pg ya hace con "require" y así no avisa en cada arranque.
    connectionString: url.replace('sslmode=require', 'sslmode=verify-full'),
    max: 4,
    idleTimeoutMillis: 10_000,
  });
  return pool;
}

/** Ejecuta SQL con marcadores `?` (se traducen a $1, $2…) y devuelve las filas. */
export async function all(sql, params = []) {
  let i = 0;
  const text = sql.replace(/\?/g, () => `$${++i}`);
  const { rows } = await (current.getStore() || getPool()).query(text, params);
  return rows;
}
export const one = async (sql, params) => (await all(sql, params))[0];
export const value = async (sql, params) => { const row = await one(sql, params); return row && Object.values(row)[0]; };
export const column = async (sql, params) => (await all(sql, params)).map((r) => Object.values(r)[0]);
/** INSERT de una fila: devuelve el id nuevo. */
export const insert = async (sql, params) => (await one(`${sql} RETURNING id`, params)).id;

/** INSERT de varias filas en una sola ida a la base. Devuelve los ids en el mismo orden de `rows`. */
export async function insertMany(table, cols, rows, { ids = true } = {}) {
  if (!rows.length) return [];
  const params = [];
  const values = rows.map((r) => `(${r.map((v) => { params.push(v); return '?'; }).join(', ')})`).join(', ');
  const out = await all(`INSERT INTO ${table} (${cols.join(', ')}) VALUES ${values}${ids ? ' RETURNING id' : ''}`, params);
  // La identidad se asigna en el orden de VALUES: ordenados, los ids corresponden fila a fila.
  return ids ? out.map((r) => r.id).sort((a, b) => a - b) : [];
}

/** Corre `fn` en una transacción. Si ya hay una abierta, se suma a ella. */
export async function tx(fn) {
  if (current.getStore()) return fn();
  const client = await getPool().connect();
  try {
    await client.query('BEGIN');
    const out = await current.run(client, fn);
    await client.query('COMMIT');
    return out;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

/** Aplica en orden las migraciones que aún no se han corrido. Un candado evita que dos arranques choquen. */
export async function migrate({ log = console.log } = {}) {
  return tx(async () => {
    await all('SELECT pg_advisory_xact_lock(4815162342)');
    await all(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version    TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);
    const applied = new Set(await column('SELECT version FROM schema_migrations'));
    let count = 0;
    for (const [version, sql] of MIGRATIONS) {
      if (applied.has(version)) continue;
      await current.getStore().query(sql); // SQL crudo: sin traducir marcadores
      await all('INSERT INTO schema_migrations (version) VALUES (?)', [version]);
      log(`  ✓ ${version}`);
      count++;
    }
    if (!count) log('  La base de datos ya está al día.');
    return count;
  });
}

export async function closeDb() {
  if (pool) await pool.end();
  pool = undefined;
}
