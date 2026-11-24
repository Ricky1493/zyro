const fs = require('fs');
const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  try {
    const sql = fs.readFileSync('09_phase2_crm_leads_update.sql', 'utf8');
    await connection.query(sql);
    console.log('Update executed successfully.');
  } catch (err) {
    console.error('Error executing SQL:', err);
  } finally {
    await connection.end();
  }
}

run();
