const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });

  try {
    const [rows] = await connection.query('DESCRIBE customers');
    console.log("Customers Table Columns:", rows.map(r => r.Field).join(', '));
  } catch (err) {
    console.error("Error describing customers:", err);
  }
  
  try {
    const [rows2] = await connection.query('DESCRIBE dealers');
    console.log("Dealers Table Columns:", rows2.map(r => r.Field).join(', '));
  } catch (err) {
    console.error("Error describing dealers:", err);
  }

  await connection.end();
}

run();
