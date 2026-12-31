// Migraciones + las dos empresas de la demo recomendada: farmacia y ferretería sobre la misma base.
// Desde la terminal: npm run preview:db (usa DATABASE_URL de .env.local).
import { fileURLToPath } from 'node:url';
import { migrate, column, closeDb } from './db.js';
import { createCompany } from './services.js';

const DEMOS = [
  { name: 'Farmacia Santa Elena', sector_key: 'farmacia', contact_name: 'Elena Rivas', city: 'Caracas', branches: 1, registers: 2, seats: 5 },
  { name: 'Ferretería El Tornillo', sector_key: 'ferreteria', contact_name: 'Carlos Medina', city: 'Valencia', branches: 2, registers: 2, seats: 6 },
];

/** Aplica migraciones e inserta las empresas de demo que falten. Devuelve cuántas creó. */
export async function seedDemo({ log = console.log } = {}) {
  await migrate({ log });
  const existing = new Set(await column('SELECT name FROM companies WHERE name = ANY(?)', [DEMOS.map((d) => d.name)]));
  let created = 0;
  for (const d of DEMOS) {
    if (existing.has(d.name)) { log(`  · ${d.name} ya existe`); continue; }
    const c = await createCompany(d);
    log(`  ✓ ${c.name} (${c.sector_name}) con ${c.modules.length} módulos`);
    created++;
  }
  return created;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDemo().then(closeDb, async (err) => { console.error(err); await closeDb(); process.exit(1); });
}
