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
    const sql = fs.readFileSync('database/13_phase3_catalog_inventory.sql', 'utf8');
    // Remove DELIMITER $$
    let cleanSql = sql.replace(/DELIMITER \$\$/g, '').replace(/DELIMITER ;/g, '').replace(/\$\$/g, ';');
    
    await connection.query(cleanSql);
    console.log('SQL executed successfully.');
  } catch (err) {
    console.error('Error executing SQL:', err);
  } finally {
    await connection.end();
  }
}

run();
