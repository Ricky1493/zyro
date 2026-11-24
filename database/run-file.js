const fs = require('fs');
const mysql = require('mysql2/promise');

async function run(filename) {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  try {
    const sql = fs.readFileSync(filename, 'utf8');
    await connection.query(sql);
    console.log(`${filename} executed successfully.`);
  } catch (err) {
    console.error('Error executing SQL:', err.message);
  } finally {
    await connection.end();
  }
}

const file = process.argv[2];
if (!file) { console.error('Usage: node run-file.js <filename.sql>'); process.exit(1); }
run(file);
