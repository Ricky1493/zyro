const fs = require('fs');
const mysql = require('mysql2/promise');

async function run() {
  const filePath = process.argv[2] || 'database/35_public_config_sp.sql';
  const sql = fs.readFileSync(filePath, 'utf8');
  
  const blocks = sql.split('$$').map(s => s.trim()).filter(s => s.length > 0);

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
      console.log('Executing block...');
      await connection.query(block);
    }
    console.log('All SQL executed successfully!');
  } catch (e) {
    console.error('Error executing SQL:', e);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

run();
