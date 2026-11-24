const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: '50.7.144.138',
  user: 'zyro_us777',
  password: 'AdDsFn5_^6r4cubh',
  database: 'admin_zyro',
  multipleStatements: true
});

async function run() {
  try {
    const query = `
DROP PROCEDURE IF EXISTS sp_GetAllCompanies;
CREATE PROCEDURE sp_GetAllCompanies(
    IN  p_search        VARCHAR(200),
    IN  p_status        VARCHAR(20),
    IN  p_page          INT,
    IN  p_page_size     INT,
    OUT p_total_count   INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) INTO p_total_count
    FROM companies c
    WHERE (p_search IS NULL OR p_search = ''
           OR c.company_name   LIKE CONCAT('%', p_search, '%')
           OR c.company_code   LIKE CONCAT('%', p_search, '%')
           OR c.contact_person LIKE CONCAT('%', p_search, '%')
           OR c.email          LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR c.status = p_status);

    SELECT c.id, c.company_name, c.company_code, c.contact_person,
           c.email, c.mobile, c.address, c.logo_url, c.theme_color,
           c.website_url, c.status, c.created_at, c.updated_at,
           sp.plan_name,
           cs.end_date AS subscription_end_date,
           cm.crm_enabled, cm.commerce_enabled, cm.static_website_enabled
    FROM companies c
    LEFT JOIN company_subscriptions cs ON cs.company_id = c.id AND cs.status = 'active'
    LEFT JOIN subscription_plans sp ON sp.id = cs.plan_id
    LEFT JOIN company_modules cm ON cm.company_id = c.id
    WHERE (p_search IS NULL OR p_search = ''
           OR c.company_name   LIKE CONCAT('%', p_search, '%')
           OR c.company_code   LIKE CONCAT('%', p_search, '%')
           OR c.contact_person LIKE CONCAT('%', p_search, '%')
           OR c.email          LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR c.status = p_status)
    ORDER BY c.created_at DESC
    LIMIT  p_page_size OFFSET v_offset;
END;

DROP PROCEDURE IF EXISTS sp_GetCompanyById;
CREATE PROCEDURE sp_GetCompanyById(IN p_id INT UNSIGNED)
BEGIN
    SELECT c.id, c.company_name, c.company_code, c.contact_person,
           c.email, c.mobile, c.address, c.logo_url, c.theme_color,
           c.website_url, c.status, c.created_at, c.updated_at,
           cm.crm_enabled, cm.commerce_enabled, cm.static_website_enabled
    FROM   companies c
    LEFT JOIN company_modules cm ON cm.company_id = c.id
    WHERE  c.id = p_id
    LIMIT  1;
END;
    `;
    console.log("Executing SP updates...");
    await pool.query(query);
    console.log("SPs updated successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await pool.end();
  }
}

run();
