// Tasa oficial del BCV (bolívares por dólar) desde ve.dolarapi.com, con caché.
// Si la API no responde se usa la última tasa guardada en cada empresa.
import { getDb } from './db.js';

const URL = process.env.PREVIEW_RATE_API_URL || 'https://ve.dolarapi.com/v1/dolares/oficial';
const TTL = 30 * 60 * 1000;
let cache = null; // { rate, updated_at, fetched_at }

export async function officialRate() {
  if (cache && Date.now() - cache.fetched_at < TTL) return cache;
  try {
    const res = await fetch(URL, { signal: AbortSignal.timeout(5000) });
    const data = await res.json();
    const rate = Number(data.promedio);
    if (res.ok && rate > 0) {
      cache = { rate: Math.round(rate * 100) / 100, updated_at: data.fechaActualizacion || null, fetched_at: Date.now() };
      // Guarda la tasa en las empresas en modo automático: así las ventas y el respaldo usan la del día.
      getDb().prepare("UPDATE companies SET exchange_rate = ? WHERE exchange_mode = 'auto'").run(cache.rate);
    }
  } catch {
    // Sin conexión: se queda la última tasa conocida.
  }
  return cache;
}

/** Completa la empresa con el estado de la tasa para mostrarlo en pantalla. */
export async function withRate(company) {
  if (company.exchange_mode !== 'auto') return { ...company, rate_info: { mode: 'manual' } };
  const r = await officialRate();
  return {
    ...company,
    exchange_rate: r?.rate ?? company.exchange_rate,
    rate_info: { mode: 'auto', live: !!r, updated_at: r?.updated_at ?? null },
  };
}
