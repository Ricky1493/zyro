-- 12_phase3_catalog_product_fields.sql
ALTER TABLE products 
ADD COLUMN mrp DECIMAL(12,2) NULL AFTER sku,
ADD COLUMN sp DECIMAL(12,2) NULL AFTER mrp,
ADD COLUMN small_description TEXT NULL AFTER product_name;
