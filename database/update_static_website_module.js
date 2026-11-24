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
    const alterQuery = `
      ALTER TABLE company_modules
      ADD COLUMN static_website_enabled TINYINT(1) NOT NULL DEFAULT 0;
    `;
    console.log("Adding static_website_enabled column...");
    try {
        await pool.query(alterQuery);
        console.log("Column added.");
    } catch (e) {
        if (e.code === 'ER_DUP_FIELDNAME') {
            console.log("Column already exists, proceeding.");
        } else {
            throw e;
        }
    }

    const query = `
DROP PROCEDURE IF EXISTS sp_GetCompanyModules;
CREATE PROCEDURE sp_GetCompanyModules(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, crm_enabled, commerce_enabled, static_website_enabled, sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled, updated_at
    FROM   company_modules
    WHERE  company_id = p_company_id
    LIMIT  1;
END;

DROP PROCEDURE IF EXISTS sp_SaveCompanyModules;
CREATE PROCEDURE sp_SaveCompanyModules(
    IN p_company_id       INT UNSIGNED,
    IN p_crm_enabled      TINYINT(1),
    IN p_commerce_enabled TINYINT(1),
    IN p_static_website_enabled TINYINT(1),
    IN p_sa_enquiry_enabled TINYINT(1),
    IN p_sa_customer_login_enabled TINYINT(1),
    IN p_sa_dealer_login_enabled TINYINT(1)
)
BEGIN
    INSERT INTO company_modules (company_id, crm_enabled, commerce_enabled, static_website_enabled, sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled)
    VALUES (p_company_id, p_crm_enabled, p_commerce_enabled, p_static_website_enabled, p_sa_enquiry_enabled, p_sa_customer_login_enabled, p_sa_dealer_login_enabled)
    ON DUPLICATE KEY UPDATE
        crm_enabled      = p_crm_enabled,
        commerce_enabled = p_commerce_enabled,
        static_website_enabled = p_static_website_enabled,
        sa_enquiry_enabled = p_sa_enquiry_enabled,
        sa_customer_login_enabled = p_sa_customer_login_enabled,
        sa_dealer_login_enabled = p_sa_dealer_login_enabled;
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
