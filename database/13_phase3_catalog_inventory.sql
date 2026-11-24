-- Add Inventory Settings columns to products table
ALTER TABLE products
ADD COLUMN track_inventory TINYINT(1) NOT NULL DEFAULT 0,
ADD COLUMN low_stock_alerts TINYINT(1) NOT NULL DEFAULT 0,
ADD COLUMN low_stock_threshold INT NOT NULL DEFAULT 0,
ADD COLUMN allow_negative_stock TINYINT(1) NOT NULL DEFAULT 0,
ADD COLUMN multi_warehouse TINYINT(1) NOT NULL DEFAULT 0,
ADD COLUMN stock_reservation TINYINT(1) NOT NULL DEFAULT 0,
ADD COLUMN batch_tracking TINYINT(1) NOT NULL DEFAULT 0,
ADD COLUMN serial_tracking TINYINT(1) NOT NULL DEFAULT 0;

-- Recreate the save procedure to include these columns
DROP PROCEDURE IF EXISTS sp_Catalog_Product_Save;

DELIMITER $$
CREATE PROCEDURE sp_Catalog_Product_Save(
    IN p_id INT UNSIGNED, 
    IN p_company_id INT UNSIGNED, 
    IN p_sku VARCHAR(100), 
    IN p_product_name VARCHAR(255), 
    IN p_description TEXT, 
    IN p_small_description TEXT, 
    IN p_mrp DECIMAL(18,2), 
    IN p_selling_price DECIMAL(18,2), 
    IN p_status VARCHAR(20), 
    IN p_meta_title VARCHAR(255), 
    IN p_meta_description TEXT, 
    IN p_slug VARCHAR(255), 
    IN p_track_inventory TINYINT(1),
    IN p_low_stock_alerts TINYINT(1),
    IN p_low_stock_threshold INT,
    IN p_allow_negative_stock TINYINT(1),
    IN p_multi_warehouse TINYINT(1),
    IN p_stock_reservation TINYINT(1),
    IN p_batch_tracking TINYINT(1),
    IN p_serial_tracking TINYINT(1),
    IN p_user_id INT UNSIGNED, 
    OUT p_new_id INT UNSIGNED, 
    OUT p_error VARCHAR(255)
) 
BEGIN 
    DECLARE v_dup INT DEFAULT 0; 
    SET p_error = NULL; 
    
    IF p_slug IS NULL OR p_slug = '' THEN 
        SET p_slug = LOWER(REPLACE(REPLACE(p_product_name, ' ', '-'), '/', '-')); 
    END IF; 
    
    IF p_id = 0 THEN 
        SELECT COUNT(*) INTO v_dup FROM products WHERE company_id = p_company_id AND sku = p_sku; 
        IF v_dup > 0 THEN 
            SET p_error = 'SKU already exists.'; 
        ELSE 
            INSERT INTO products (
                company_id, sku, product_name, description, small_description, mrp, selling_price, status, 
                meta_title, meta_description, slug, 
                track_inventory, low_stock_alerts, low_stock_threshold, allow_negative_stock,
                multi_warehouse, stock_reservation, batch_tracking, serial_tracking,
                created_by, updated_by
            ) VALUES (
                p_company_id, p_sku, p_product_name, p_description, p_small_description, p_mrp, p_selling_price, p_status, 
                p_meta_title, p_meta_description, p_slug, 
                p_track_inventory, p_low_stock_alerts, p_low_stock_threshold, p_allow_negative_stock,
                p_multi_warehouse, p_stock_reservation, p_batch_tracking, p_serial_tracking,
                p_user_id, p_user_id
            ); 
            SET p_new_id = LAST_INSERT_ID(); 
        END IF; 
    ELSE 
        SELECT COUNT(*) INTO v_dup FROM products WHERE company_id = p_company_id AND sku = p_sku AND id != p_id; 
        IF v_dup > 0 THEN 
            SET p_error = 'SKU already exists.'; 
        ELSE 
            UPDATE products SET 
                sku = p_sku, 
                product_name = p_product_name, 
                description = p_description, 
                small_description = p_small_description, 
                mrp = p_mrp, 
                selling_price = p_selling_price, 
                status = p_status, 
                meta_title = p_meta_title, 
                meta_description = p_meta_description, 
                slug = p_slug, 
                track_inventory = p_track_inventory,
                low_stock_alerts = p_low_stock_alerts,
                low_stock_threshold = p_low_stock_threshold,
                allow_negative_stock = p_allow_negative_stock,
                multi_warehouse = p_multi_warehouse,
                stock_reservation = p_stock_reservation,
                batch_tracking = p_batch_tracking,
                serial_tracking = p_serial_tracking,
                updated_by = p_user_id 
            WHERE id = p_id AND company_id = p_company_id; 
            
            SET p_new_id = p_id; 
        END IF; 
    END IF; 
END$$
DELIMITER ;
