// Migración 003_simplify. SQL de Postgres; vive aquí para que viaje dentro de la función de Vercel.
export default `
-- Tasa automática, tasa congelada por venta y preguntas de descubrimiento con respuestas rápidas.

ALTER TABLE companies ADD COLUMN exchange_mode TEXT NOT NULL DEFAULT 'auto' CHECK (exchange_mode IN ('auto', 'manual'));
ALTER TABLE sales ADD COLUMN exchange_rate DOUBLE PRECISION;

-- options: JSON [{ "label": "...", "module": "clave opcional que se recomienda activar" }]
ALTER TABLE discovery_questions ADD COLUMN options TEXT NOT NULL DEFAULT '[]';

UPDATE discovery_questions SET question = '¿Cómo llevan hoy el inventario y las ventas?', hint = NULL,
  options = '[{"label":"Cuaderno"},{"label":"Excel"},{"label":"WhatsApp"},{"label":"Otro sistema"},{"label":"No lo llevan"}]'
  WHERE key = 'hoy';
UPDATE discovery_questions SET question = '¿Qué tamaño tiene el negocio?', hint = NULL,
  options = '[{"label":"Un solo local"},{"label":"Varias sucursales","module":"sucursales"},{"label":"Almacén aparte","module":"sucursales"},{"label":"Más de una caja","module":"caja"}]'
  WHERE key = 'tamano';
UPDATE discovery_questions SET question = '¿Qué se les pierde o se les descuadra?', hint = NULL,
  options = '[{"label":"Mercancía (mermas)"},{"label":"El efectivo de la caja","module":"caja"},{"label":"Productos vencidos","module":"lotes"},{"label":"Nada en particular"}]'
  WHERE key = 'perdidas';
UPDATE discovery_questions SET question = '¿Venden a crédito?', hint = NULL,
  options = '[{"label":"No, todo de contado"},{"label":"Sí, a clientes fijos","module":"credito"},{"label":"Sí, a contratistas","module":"credito"},{"label":"Hacen presupuestos","module":"cotizaciones"}]'
  WHERE key = 'credito';
UPDATE discovery_questions SET question = '¿Qué quisiera ver el dueño cada día?', hint = NULL,
  options = '[{"label":"Cuánto vendió"},{"label":"Qué falta reponer"},{"label":"Cuánto ganó"},{"label":"Quién le debe","module":"credito"},{"label":"Qué está por vencer","module":"lotes"}]'
  WHERE key = 'reporte';
`;
