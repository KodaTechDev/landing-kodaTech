// Base de datos de Preview Koda: SQLite con migraciones numeradas.
// En Vercel vive en /tmp (temporal: se rehace con las empresas de demo cuando la función arranca en frío).
// En local vive en .data/preview-koda.db. Para fijar otra ruta: PREVIEW_DB.
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import m001 from './migrations/001_schema.js';
import m002 from './migrations/002_catalog.js';
import m003 from './migrations/003_simplify.js';
import m004 from './migrations/004_invoices.js';

const MIGRATIONS = [
  ['001_schema.sql', m001],
  ['002_catalog.sql', m002],
  ['003_simplify.sql', m003],
  ['004_invoices.sql', m004],
];

const DB_PATH = process.env.PREVIEW_DB
  || (process.env.VERCEL ? '/tmp/preview-koda.db' : path.join(process.cwd(), '.data', 'preview-koda.db'));

let db;

export function getDb() {
  if (db) return db;
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

/** Aplica en orden las migraciones que aún no se han corrido. */
export function migrate({ log = console.log } = {}) {
  const conn = getDb();
  conn.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    version    TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
  const applied = new Set(conn.prepare('SELECT version FROM schema_migrations').pluck().all());
  let count = 0;
  for (const [version, sql] of MIGRATIONS) {
    if (applied.has(version)) continue;
    conn.transaction(() => {
      conn.exec(sql);
      conn.prepare('INSERT INTO schema_migrations (version) VALUES (?)').run(version);
    })();
    log(`  ✓ ${version}`);
    count++;
  }
  if (!count) log('  La base de datos ya está al día.');
  return count;
}

export { DB_PATH };
