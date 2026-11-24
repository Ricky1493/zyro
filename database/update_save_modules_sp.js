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
    console.log("Executing SP update...");
    await pool.query(query);
    console.log("SP updated successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await pool.end();
  }
}

run();
