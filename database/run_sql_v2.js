const fs = require('fs');
const mysql = require('mysql2/promise');
const path = require('path');

async function run() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error('Please provide a SQL file path.');
    process.exit(1);
  }

  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  try {
    const fullPath = path.resolve(filePath);
    console.log(`Reading file: ${fullPath}`);
    const sql = fs.readFileSync(fullPath, 'utf8');
    
    // Simple multi-statement execution
    // Note: This won't work well with complex DELIMITER logic, 
    // but for my 34_phase7_cms_featured.sql it should be fine.
    await connection.query(sql);
    
    console.log('SQL executed successfully.');
  } catch (err) {
    console.error('Error executing SQL:', err);
  } finally {
    await connection.end();
  }
}

run();
