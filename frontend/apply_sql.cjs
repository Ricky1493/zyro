const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  console.log("Connected to database");

  const files = [
    'e:\\W2WW\\Projects\\Zyro\\database\\update_source_col.sql',
    'e:\\W2WW\\Projects\\Zyro\\database\\15_phase4_commerce_sp.sql'
  ];

  for (const file of files) {
    if (fs.existsSync(file)) {
      console.log(`Executing ${file}...`);
      const sql = fs.readFileSync(file, 'utf8');
      try {
        await connection.query(sql);
        console.log(`Successfully executed ${file}`);
      } catch (err) {
        console.error(`Error executing ${file}:`, err.message);
      }
    }
  }

  await connection.end();
}

run();
