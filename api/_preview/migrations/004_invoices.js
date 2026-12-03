// Migración 004_invoices. SQL de Postgres; vive aquí para que viaje dentro de la función de Vercel.
export default `
-- Compras registradas como facturas del proveedor: número y fecha de la factura.
ALTER TABLE purchases ADD COLUMN invoice_number TEXT;
ALTER TABLE purchases ADD COLUMN invoice_date TEXT;

UPDATE purchases SET invoice_number = lpad((4810 + id * 37)::text, 6, '0'), invoice_date = left(created_at, 10)
  WHERE invoice_number IS NULL;
`;
