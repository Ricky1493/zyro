const fs = require('fs');
const mysql = require('mysql2/promise');

async function run() {
  const sql = fs.readFileSync('database/25_phase6_visit_sp.sql', 'utf8');
  
  // Remove USE line and split by $$
  const cleanSql = sql.replace(/USE admin_zyro;/g, '');
  const blocks = cleanSql.split('$$').map(s => s.trim()).filter(s => s.length > 0);

  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  try {
    for (const block of blocks) {
      console.log('Executing SP creation block...');
      await connection.query(block);
    }
    console.log('Phase 6 Stored Procedures created successfully!');
  } catch (e) {
    console.error('Error executing SQL:', e);
  } finally {
    await connection.end();
  }
}

run();
