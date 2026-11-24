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
DROP PROCEDURE IF EXISTS sp_GetCompanyModules;
CREATE PROCEDURE sp_GetCompanyModules(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, crm_enabled, commerce_enabled, static_website_enabled, sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled, updated_at
    FROM   company_modules
    WHERE  company_id = p_company_id
    LIMIT  1;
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
