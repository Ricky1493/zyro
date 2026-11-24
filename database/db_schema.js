const mysql = require('mysql2/promise');

async function getSchemas() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    port: 3306
  });

  try {
    const tables = ['company_settings', 'company_branding', 'crm_config', 'inventory_settings'];
    for (const t of tables) {
      try {
        const [rows] = await conn.query(`SHOW CREATE TABLE ${t}`);
        console.log(`\n--- ${t} ---`);
        console.log(rows[0]['Create Table']);
      } catch(e) {
        console.log(`Table ${t} not found or error: ${e.message}`);
      }
    }
  } finally {
    await conn.end();
  }
}

getSchemas().catch(console.error);
