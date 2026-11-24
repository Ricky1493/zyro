-- 36_product_collections_display.sql

-- 1. Add new columns
ALTER TABLE cms_product_collections ADD COLUMN show_on_homepage TINYINT(1) DEFAULT 1;
ALTER TABLE cms_product_collections ADD COLUMN show_on_product_list TINYINT(1) DEFAULT 0;
ALTER TABLE cms_product_collections ADD COLUMN show_on_product_details TINYINT(1) DEFAULT 0;
ALTER TABLE cms_product_collections ADD COLUMN target_category_ids VARCHAR(2000) DEFAULT NULL;
ALTER TABLE cms_product_collections ADD COLUMN target_product_ids VARCHAR(2000) DEFAULT NULL;

-- 2. Update sp_cms_collection_save
DROP PROCEDURE IF EXISTS sp_cms_collection_save;
CREATE PROCEDURE sp_cms_collection_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_title VARCHAR(255),
    IN p_sort_order INT,
    IN p_is_active TINYINT(1),
    IN p_show_on_homepage TINYINT(1),
    IN p_show_on_product_list TINYINT(1),
    IN p_show_on_product_details TINYINT(1),
    IN p_target_category_ids VARCHAR(2000),
    IN p_target_product_ids VARCHAR(2000)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_product_collections SET
            title = p_title,
            sort_order = p_sort_order,
            is_active = p_is_active,
            show_on_homepage = p_show_on_homepage,
            show_on_product_list = p_show_on_product_list,
            show_on_product_details = p_show_on_product_details,
            target_category_ids = p_target_category_ids,
            target_product_ids = p_target_product_ids
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_product_collections (
            company_id, title, sort_order, is_active, 
            show_on_homepage, show_on_product_list, show_on_product_details,
            target_category_ids, target_product_ids
        )
        VALUES (
            p_company_id, p_title, p_sort_order, p_is_active,
            p_show_on_homepage, p_show_on_product_list, p_show_on_product_details,
            p_target_category_ids, p_target_product_ids
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

-- 3. Update sp_GetPublicCompanyConfig to fetch new fields
DROP PROCEDURE IF EXISTS sp_GetPublicCompanyConfig;
CREATE PROCEDURE sp_GetPublicCompanyConfig(
    IN p_host VARCHAR(300),
    IN p_company_code VARCHAR(50)
)
BEGIN
    DECLARE v_company_id INT UNSIGNED;

    IF p_company_code IS NOT NULL AND p_company_code != '' THEN
        SELECT id INTO v_company_id FROM companies WHERE company_code = p_company_code LIMIT 1;
    END IF;

    IF v_company_id IS NULL THEN
        SELECT id INTO v_company_id
        FROM companies
        WHERE website_url LIKE CONCAT('%', p_host, '%')
           OR company_code = SUBSTRING_INDEX(p_host, '.', 1)
        LIMIT 1;
    END IF;

    IF v_company_id IS NOT NULL THEN
        -- 1. Branding
        SELECT
            c.id, c.company_name, c.company_code,
            b.logo_url, b.favicon_url, b.theme_color,
            b.primary_color, b.secondary_color, b.header_style, b.footer_style,
            b.website_name, b.contact_email, b.contact_phone, b.contact_address
        FROM companies c
        LEFT JOIN company_branding b ON b.company_id = c.id
        WHERE c.id = v_company_id;

        -- 2. Commerce Config
        SELECT * FROM commerce_config WHERE company_id = v_company_id;

        -- 3. Social Links
        SELECT platform, url FROM social_media_links WHERE company_id = v_company_id AND is_active = 1;

        -- 4. Homepage Sections
        SELECT section_type, sort_order, title, subtitle, content, background_image
        FROM cms_homepage_sections
        WHERE company_id = v_company_id AND is_enabled = 1
        ORDER BY sort_order ASC;

        -- 5. Homepage Banners
        SELECT title, subtitle, image_url, button_text, button_url, sort_order
        FROM cms_banners
        WHERE company_id = v_company_id AND is_active = 1 AND show_on_homepage = 1
        ORDER BY sort_order ASC;

        -- 6. Old Featured Products
        SELECT 1 WHERE FALSE;

        -- 7. Featured Categories
        SELECT phn.id, phn.node_name, phn.slug
        FROM cms_featured_categories fc
        JOIN product_hierarchy_nodes phn ON fc.category_id = phn.id
        WHERE fc.company_id = v_company_id AND fc.status = 1
        ORDER BY fc.sort_order ASC;

        -- 8. Product Collections (Updated)
        SELECT 
            id, title, sort_order, is_active,
            show_on_homepage, show_on_product_list, show_on_product_details,
            target_category_ids, target_product_ids
        FROM cms_product_collections 
        WHERE company_id = v_company_id AND is_active = 1 
        ORDER BY sort_order ASC;

        -- 9. Product Collection Items
        SELECT cp.collection_id, p.id, p.product_name, p.sku, p.slug, p.mrp, p.selling_price, 
               (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = 1 LIMIT 1) AS primary_image_url
        FROM cms_collection_products cp
        JOIN products p ON cp.product_id = p.id
        JOIN cms_product_collections pc ON cp.collection_id = pc.id
        WHERE pc.company_id = v_company_id AND pc.is_active = 1
        ORDER BY cp.sort_order ASC;
    END IF;
END;
