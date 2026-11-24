-- Phase 7.2 CMS Enhancements - Missing Tables and Columns

-- 1. Add Show On Homepage to Banners
-- ALTER TABLE cms_banners 
-- ADD COLUMN show_on_homepage TINYINT(1) DEFAULT 0 AFTER is_active;

-- 2. Featured Products Mapping Table
CREATE TABLE IF NOT EXISTS cms_featured_products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    sort_order INT DEFAULT 0,
    status TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    UNIQUE KEY (company_id, product_id)
);

-- 3. Featured Categories Mapping Table
CREATE TABLE IF NOT EXISTS cms_featured_categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    category_id INT UNSIGNED NOT NULL,
    sort_order INT DEFAULT 0,
    status TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES product_hierarchy_nodes(id) ON DELETE CASCADE,
    UNIQUE KEY (company_id, category_id)
);

-- 4. Update sp_cms_banner_save
DROP PROCEDURE IF EXISTS sp_cms_banner_save;
CREATE PROCEDURE sp_cms_banner_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_banner_type VARCHAR(50),
    IN p_title VARCHAR(255),
    IN p_subtitle TEXT,
    IN p_image_url VARCHAR(500),
    IN p_button_text VARCHAR(100),
    IN p_button_url VARCHAR(500),
    IN p_sort_order INT,
    IN p_is_active TINYINT(1),
    IN p_show_on_homepage TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_banners SET
            banner_type = p_banner_type,
            title = p_title,
            subtitle = p_subtitle,
            image_url = p_image_url,
            button_text = p_button_text,
            button_url = p_button_url,
            sort_order = p_sort_order,
            is_active = p_is_active,
            show_on_homepage = p_show_on_homepage
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_banners (
            company_id, banner_type, title, subtitle, image_url, button_text, button_url, sort_order, is_active, show_on_homepage
        ) VALUES (
            p_company_id, p_banner_type, p_title, p_subtitle, p_image_url, p_button_text, p_button_url, p_sort_order, p_is_active, p_show_on_homepage
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

-- 5. Stored Procedures for Featured Products
DROP PROCEDURE IF EXISTS sp_cms_featured_product_save;
CREATE PROCEDURE sp_cms_featured_product_save(
    IN p_company_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_sort_order INT,
    IN p_status TINYINT(1)
)
BEGIN
    INSERT INTO cms_featured_products (company_id, product_id, sort_order, status)
    VALUES (p_company_id, p_product_id, p_sort_order, p_status)
    ON DUPLICATE KEY UPDATE
        sort_order = p_sort_order,
        status = p_status;
END;

DROP PROCEDURE IF EXISTS sp_cms_featured_product_list;
CREATE PROCEDURE sp_cms_featured_product_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT fp.*, p.product_name, p.sku, p.slug, p.mrp, p.selling_price, 
           (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = 1 LIMIT 1) AS primary_image_url
    FROM cms_featured_products fp
    JOIN products p ON fp.product_id = p.id
    WHERE fp.company_id = p_company_id
    ORDER BY fp.sort_order ASC;
END;

DROP PROCEDURE IF EXISTS sp_cms_featured_product_delete;
CREATE PROCEDURE sp_cms_featured_product_delete(IN p_company_id INT UNSIGNED, IN p_product_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_featured_products WHERE company_id = p_company_id AND product_id = p_product_id;
END;

-- 6. Stored Procedures for Featured Categories
DROP PROCEDURE IF EXISTS sp_cms_featured_category_save;
CREATE PROCEDURE sp_cms_featured_category_save(
    IN p_company_id INT UNSIGNED,
    IN p_category_id INT UNSIGNED,
    IN p_sort_order INT,
    IN p_status TINYINT(1)
)
BEGIN
    INSERT INTO cms_featured_categories (company_id, category_id, sort_order, status)
    VALUES (p_company_id, p_category_id, p_sort_order, p_status)
    ON DUPLICATE KEY UPDATE
        sort_order = p_sort_order,
        status = p_status;
END;

DROP PROCEDURE IF EXISTS sp_cms_featured_category_list;
CREATE PROCEDURE sp_cms_featured_category_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT fc.*, phn.node_name as category_name, phn.slug
    FROM cms_featured_categories fc
    JOIN product_hierarchy_nodes phn ON fc.category_id = phn.id
    WHERE fc.company_id = p_company_id
    ORDER BY fc.sort_order ASC;
END;

DROP PROCEDURE IF EXISTS sp_cms_featured_category_delete;
CREATE PROCEDURE sp_cms_featured_category_delete(IN p_company_id INT UNSIGNED, IN p_category_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_featured_categories WHERE company_id = p_company_id AND category_id = p_category_id;
END;

-- 7. Update sp_GetPublicCompanyConfig to include all homepage data
DROP PROCEDURE IF EXISTS sp_GetPublicCompanyConfig;
CREATE PROCEDURE sp_GetPublicCompanyConfig(
    IN p_host VARCHAR(300),
    IN p_company_code VARCHAR(50)
)
BEGIN
    DECLARE v_company_id INT UNSIGNED;

    -- 1. Find Company ID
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
        -- 3. Branding
        SELECT
            c.id, c.company_name, c.company_code,
            b.logo_url, b.favicon_url, b.theme_color,
            b.primary_color, b.secondary_color, b.header_style, b.footer_style,
            b.website_name, b.contact_email, b.contact_phone, b.contact_address
        FROM companies c
        LEFT JOIN company_branding b ON b.company_id = c.id
        WHERE c.id = v_company_id;

        -- 4. Commerce Config
        SELECT * FROM commerce_config WHERE company_id = v_company_id;

        -- 5. Social Links
        SELECT platform, url FROM social_media_links WHERE company_id = v_company_id AND is_active = 1;

        -- 6. Homepage Sections
        SELECT section_type, sort_order, title, subtitle, content, background_image
        FROM cms_homepage_sections
        WHERE company_id = v_company_id AND is_enabled = 1
        ORDER BY sort_order ASC;

        -- 7. Homepage Banners
        SELECT title, subtitle, image_url, button_text, button_url, sort_order
        FROM cms_banners
        WHERE company_id = v_company_id AND is_active = 1 AND show_on_homepage = 1
        ORDER BY sort_order ASC;

        -- 8. Featured Products
        SELECT p.id, p.product_name, p.sku, p.slug, p.mrp, p.selling_price, 
               (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = 1 LIMIT 1) AS primary_image_url
        FROM cms_featured_products fp
        JOIN products p ON fp.product_id = p.id
        WHERE fp.company_id = v_company_id AND fp.status = 1
        ORDER BY fp.sort_order ASC;

        -- 9. Featured Categories
        SELECT phn.id, phn.node_name, phn.slug
        FROM cms_featured_categories fc
        JOIN product_hierarchy_nodes phn ON fc.category_id = phn.id
        WHERE fc.company_id = v_company_id AND fc.status = 1
        ORDER BY fc.sort_order ASC;
    END IF;
END;
