const mysql = require('mysql2/promise');

async function run() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro', multipleStatements: false
  });
  try {
    // Step 1: Update website_url for company ID 1 (localhost dev mapping)
    const [r1] = await conn.query(
      "UPDATE companies SET website_url = 'localhost' WHERE id = 1 AND (website_url IS NULL OR website_url = '')"
    );
    console.log('Step 1 - website_url update:', r1.affectedRows, 'row(s) affected');

    // Step 2a: Drop old SP
    await conn.query('DROP PROCEDURE IF EXISTS sp_GetPublicCompanyConfig');
    console.log('Step 2 - Dropped old SP');

    // Step 2b: Create new SP with localhost fallback
    const spSql = `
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
        SELECT id INTO v_company_id FROM companies
        WHERE website_url LIKE CONCAT('%', p_host, '%') LIMIT 1;
    END IF;

    IF v_company_id IS NULL THEN
        SELECT id INTO v_company_id FROM companies
        WHERE company_code = SUBSTRING_INDEX(p_host, '.', 1) LIMIT 1;
    END IF;

    IF v_company_id IS NULL AND p_host = 'localhost' THEN
        SET v_company_id = 1;
    END IF;

    IF v_company_id IS NOT NULL THEN
        SELECT c.id, c.company_name, c.company_code, b.logo_url, b.favicon_url, b.theme_color,
               b.primary_color, b.secondary_color, b.header_style, b.footer_style,
               b.website_name, b.contact_email, b.contact_phone, b.contact_address
        FROM companies c LEFT JOIN company_branding b ON b.company_id = c.id WHERE c.id = v_company_id;

        SELECT * FROM commerce_config WHERE company_id = v_company_id;

        SELECT platform, url FROM social_media_links WHERE company_id = v_company_id AND is_active = 1;

        SELECT section_type, sort_order, title, subtitle, content, background_image
        FROM cms_homepage_sections WHERE company_id = v_company_id AND is_enabled = 1 ORDER BY sort_order ASC;

        SELECT title, subtitle, image_url, button_text, button_url, sort_order
        FROM cms_banners WHERE company_id = v_company_id AND is_active = 1 AND show_on_homepage = 1 ORDER BY sort_order ASC;

        SELECT 1 WHERE FALSE;

        SELECT phn.id, phn.node_name, phn.slug
        FROM cms_featured_categories fc
        JOIN product_hierarchy_nodes phn ON fc.category_id = phn.id
        WHERE fc.company_id = v_company_id AND fc.status = 1 ORDER BY fc.sort_order ASC;

        SELECT id, title, sort_order, is_active, show_on_homepage, show_on_product_list, show_on_product_details,
               target_category_ids, target_product_ids
        FROM cms_product_collections WHERE company_id = v_company_id AND is_active = 1 ORDER BY sort_order ASC;

        SELECT cp.collection_id, p.id, p.product_name, p.sku, p.slug, p.mrp, p.selling_price,
               (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = 1 LIMIT 1) AS primary_image_url
        FROM cms_collection_products cp
        JOIN products p ON cp.product_id = p.id
        JOIN cms_product_collections pc ON cp.collection_id = pc.id
        WHERE pc.company_id = v_company_id AND pc.is_active = 1 ORDER BY cp.sort_order ASC;
    END IF;
END`;

    await conn.query(spSql);
    console.log('Step 2 - Created new SP with localhost fallback');

    // Verify
    const [r3] = await conn.query("SELECT website_url FROM companies WHERE id = 1");
    console.log('Verification - company 1 website_url:', r3[0] ? r3[0].website_url : 'NULL');
    console.log('\nDone! localhost now resolves to company ID 1.');
    console.log('To go live: UPDATE companies SET website_url = \'your-domain.com\' WHERE id = 1');
  } catch(e) {
    console.error('Error:', e.message);
  } finally {
    await conn.end();
  }
}

run();
