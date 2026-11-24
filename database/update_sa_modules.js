const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: '50.7.144.138',
  user: 'zyro_us777',
  password: 'AdDsFn5_^6r4cubh',
  database: 'admin_zyro',
});

async function run() {
  try {
    const query = `
      ALTER TABLE company_modules
      ADD COLUMN sa_enquiry_enabled TINYINT(1) NOT NULL DEFAULT 1,
      ADD COLUMN sa_customer_login_enabled TINYINT(1) NOT NULL DEFAULT 1,
      ADD COLUMN sa_dealer_login_enabled TINYINT(1) NOT NULL DEFAULT 1;
    `;
    console.log("Executing ALTER TABLE on company_modules...");
    await pool.query(query);
    console.log("Columns added successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await pool.end();
  }
}

run();
