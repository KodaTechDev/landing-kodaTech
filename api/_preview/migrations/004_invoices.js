// Migración 004_invoices. El SQL vive aquí para que viaje dentro de la función de Vercel.
export default `
-- Compras registradas como facturas del proveedor: número y fecha de la factura.
ALTER TABLE purchases ADD COLUMN invoice_number TEXT;
ALTER TABLE purchases ADD COLUMN invoice_date TEXT;

UPDATE purchases SET invoice_number = printf('%06d', 4810 + id * 37), invoice_date = date(created_at)
  WHERE invoice_number IS NULL;
`;
