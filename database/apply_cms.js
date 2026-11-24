const mysql = require('mysql2/promise');
const fs = require('fs');

const pool = mysql.createPool({
  host: '50.7.144.138',
  user: 'zyro_us777',
  password: 'AdDsFn5_^6r4cubh',
  database: 'admin_zyro',
  multipleStatements: true
});

async function run() {
  try {
    const tablesSql = fs.readFileSync('32_phase7_cms_tables.sql', 'utf8');
    const spsSql = fs.readFileSync('33_phase7_cms_sps.sql', 'utf8');

    console.log("Executing CMS tables SQL...");
    await pool.query(tablesSql);
    
    console.log("Executing CMS SPs SQL...");
    await pool.query(spsSql);

    console.log("CMS tables and SPs applied successfully!");
  } catch (error) {
    console.error("Migration failed:", error);
  } finally {
    await pool.end();
  }
}

run();
