-- ============================================================
-- 37_localhost_dev_config.sql
-- Local Development: Map localhost → Company ID 1
-- ============================================================
-- HOW COMPANY AUTO-DETECTION WORKS:
--   The login page calls GET /api/public/company-config?host={window.location.hostname}
--   sp_GetPublicCompanyConfig resolves the company by matching the host using this priority:
--
--   Priority 1: explicit company_code param (legacy/fallback, not used from login page)
--   Priority 2: companies.website_url LIKE '%{host}%'    ← MAIN method for live server
--   Priority 3: company_code = first subdomain of host   ← e.g. acme.zyro.com → 'acme'
--   Priority 4: host = 'localhost' → company_id = 1      ← DEV ONLY fallback
--
-- ============================================================
-- TO GO LIVE (2 options — pick one):
--
--   OPTION A (Recommended) — Set website_url in the DB:
--     UPDATE companies SET website_url = 'portal.acme.com' WHERE id = 1;
--   This is also editable via Super Admin → Companies → Edit → Website URL field.
--
--   OPTION B — If your company_code matches the first subdomain of your domain:
--     e.g. company_code = 'acme'  and  domain = 'acme.yourplatform.com'
--     No DB change needed — Priority 3 handles it automatically.
--
-- NO CODE CHANGES are required to go live — only a DB value update.
-- ============================================================

-- Step 1: Set website_url = 'localhost' for company ID 1 (local dev mapping)
-- When going live, update this value to your production domain (Option A above).
UPDATE companies
SET website_url = 'localhost'
WHERE id = 1
  AND (website_url IS NULL OR website_url = '');

-- Step 2: Drop and recreate sp_GetPublicCompanyConfig with localhost fallback
DROP PROCEDURE IF EXISTS sp_GetPublicCompanyConfig;

DELIMITER $$

CREATE PROCEDURE sp_GetPublicCompanyConfig(
    IN p_host VARCHAR(300),
    IN p_company_code VARCHAR(50)
)
BEGIN
    DECLARE v_company_id INT UNSIGNED;

    -- Priority 1: Resolve by explicit company_code param (legacy support)
    IF p_company_code IS NOT NULL AND p_company_code != '' THEN
        SELECT id INTO v_company_id FROM companies WHERE company_code = p_company_code LIMIT 1;
    END IF;

    -- Priority 2: Resolve by website_url matching the request host
    --             Set companies.website_url = 'portal.acme.com' to use this.
    IF v_company_id IS NULL THEN
        SELECT id INTO v_company_id
        FROM companies
        WHERE website_url LIKE CONCAT('%', p_host, '%')
        LIMIT 1;
    END IF;

    -- Priority 3: Resolve by company_code = first subdomain of host
    --             e.g. host = 'acme.zyro.com'  →  tries company_code = 'acme'
    IF v_company_id IS NULL THEN
        SELECT id INTO v_company_id
        FROM companies
        WHERE company_code = SUBSTRING_INDEX(p_host, '.', 1)
        LIMIT 1;
    END IF;

    -- Priority 4: localhost dev fallback → resolves to company_id = 1
    --             SAFE TO LEAVE IN PRODUCTION: 'localhost' will never be a real hostname
    --             in a deployed environment, so this block never fires on live servers.
    IF v_company_id IS NULL AND p_host = 'localhost' THEN
        SET v_company_id = 1;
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

        -- 6. Old Featured Products (empty result set for compatibility)
        SELECT 1 WHERE FALSE;

        -- 7. Featured Categories
        SELECT phn.id, phn.node_name, phn.slug
        FROM cms_featured_categories fc
        JOIN product_hierarchy_nodes phn ON fc.category_id = phn.id
        WHERE fc.company_id = v_company_id AND fc.status = 1
        ORDER BY fc.sort_order ASC;

        -- 8. Product Collections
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
END$$

DELIMITER ;
