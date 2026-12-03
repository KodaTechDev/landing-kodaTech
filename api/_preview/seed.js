// Crea las dos empresas de la demo recomendada: farmacia y ferretería sobre la misma base.
import { fileURLToPath } from 'node:url';
import { migrate, getDb } from './db.js';
import { createCompany } from './services.js';

const DEMOS = [
  { name: 'Farmacia Santa Elena', sector_key: 'farmacia', contact_name: 'Elena Rivas', city: 'Caracas', branches: 1, registers: 2, seats: 5 },
  { name: 'Ferretería El Tornillo', sector_key: 'ferreteria', contact_name: 'Carlos Medina', city: 'Valencia', branches: 2, registers: 2, seats: 6 },
];

/** Inserta las empresas de demo que falten. Devuelve cuántas creó. */
export function seedDemo({ log = console.log } = {}) {
  migrate({ log: () => {} });
  const existing = new Set(getDb().prepare('SELECT name FROM companies').pluck().all());
  let created = 0;
  for (const d of DEMOS) {
    if (existing.has(d.name)) { log(`  · ${d.name} ya existe`); continue; }
    const c = createCompany(d);
    log(`  ✓ ${c.name} (${c.sector_name}) con ${c.modules.length} módulos`);
    created++;
  }
  return created;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) seedDemo();
