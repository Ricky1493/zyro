const mysql = require('mysql2/promise');
const fs = require('fs');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  let sql = fs.readFileSync('42_state_city_masters.sql', 'utf8');
  sql = sql.replace(/^DELIMITER.*$/gm, '');
  
  // Split the file using // delimiter
  const parts = sql.split('//').map(p => p.trim()).filter(p => p);
  
  for (const part of parts) {
    if (part) {
      try {
        console.log("Executing block starts with: " + part.substring(0, 50));
        await connection.query(part);
      } catch (err) {
        console.error("Error executing block:", err);
        process.exit(1);
      }
    }
  }

  console.log("Done");
  await connection.end();
}

run();
