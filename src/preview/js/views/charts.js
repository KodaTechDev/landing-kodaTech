import { esc, money, date } from '../util.js';

/** Barras de ventas por día. El día de hoy se pinta en naranja. */
export function dailyBars(series, company, { height = 220 } = {}) {
  const w = 720, h = height, padL = 8, padB = 26, padT = 18;
  const max = Math.max(1, ...series.map((d) => d.total));
  const bw = (w - padL * 2) / series.length;
  const bars = series.map((d, i) => {
    const bh = ((h - padB - padT) * d.total) / max;
    const x = padL + i * bw + bw * 0.18;
    const y = h - padB - bh;
    const isToday = i === series.length - 1;
    const label = date(d.day, { day: 'numeric' });
    return `<g><title>${esc(date(d.day, { weekday: 'long', day: 'numeric', month: 'long' }))}: ${esc(money(d.total, company))} en ${d.count} ventas</title>
      <rect class="bar ${isToday ? 'today' : ''}" x="${x}" y="${y}" width="${bw * 0.64}" height="${Math.max(bh, d.total ? 2 : 0)}" rx="3"/>
      <text x="${x + bw * 0.32}" y="${h - 8}" text-anchor="middle">${isToday ? 'Hoy' : label}</text></g>`;
  }).join('');
  const peak = series.reduce((a, d) => (d.total > a.total ? d : a), series[0]);
  const pi = series.indexOf(peak);
  const peakLabel = peak.total ? `<text x="${padL + pi * bw + bw * 0.5}" y="${h - padB - ((h - padB - padT) * peak.total) / max - 6}" text-anchor="middle" style="font-weight:600;fill:var(--ink)">${esc(money(peak.total, company))}</text>` : '';
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Ventas por día, últimos 14 días">
    <line class="grid" x1="0" x2="${w}" y1="${h - padB}" y2="${h - padB}"/>${bars}${peakLabel}</svg>`;
}

/** Barras horizontales simples (top productos, medios de pago). */
export function hbars(rows, { label, value, format }) {
  const max = Math.max(1, ...rows.map(value));
  return `<div class="hbars">${rows.map((r) => `
    <div class="hbar"><span class="name" title="${esc(label(r))}">${esc(label(r))}</span>
      <span class="track"><i style="width:${(value(r) / max) * 100}%"></i></span>
      <span class="num small">${esc(format(r))}</span></div>`).join('')}</div>`;
}

/** Anillo de margen. */
export function ring(pct, size = 92) {
  const r = 38, c = 2 * Math.PI * r, v = Math.max(0, Math.min(100, pct));
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="Margen ${v}%">
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--mist)" stroke-width="12"/>
    <circle cx="50" cy="50" r="${r}" fill="none" stroke="var(--brand)" stroke-width="12" stroke-linecap="round"
      stroke-dasharray="${(c * v) / 100} ${c}" transform="rotate(-90 50 50)"/>
    <text x="50" y="56" text-anchor="middle" style="font:600 20px var(--display);fill:var(--ink)">${Math.round(v)}%</text></svg>`;
}
