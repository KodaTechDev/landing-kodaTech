// Migración 005_cascade_company. SQL de Postgres; vive aquí para que viaje dentro de la función de Vercel.
export default `
-- Borrar una empresa se lleva todo lo suyo. Postgres revisa las llaves foráneas durante la cascada,
-- así que las referencias entre tablas de la misma empresa también deben ceder.
ALTER TABLE purchase_items DROP CONSTRAINT purchase_items_product_id_fkey,
  ADD CONSTRAINT purchase_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
ALTER TABLE sale_items DROP CONSTRAINT sale_items_product_id_fkey,
  ADD CONSTRAINT sale_items_product_id_fkey FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE;
ALTER TABLE purchases DROP CONSTRAINT purchases_supplier_id_fkey,
  ADD CONSTRAINT purchases_supplier_id_fkey FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL;
ALTER TABLE sales DROP CONSTRAINT sales_customer_id_fkey,
  ADD CONSTRAINT sales_customer_id_fkey FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL;
ALTER TABLE sales DROP CONSTRAINT sales_quote_id_fkey,
  ADD CONSTRAINT sales_quote_id_fkey FOREIGN KEY (quote_id) REFERENCES sales(id) ON DELETE SET NULL;
`;
