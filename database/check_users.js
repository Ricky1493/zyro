const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });

  try {
    const [rows] = await connection.query('SELECT email, password_hash FROM company_users LIMIT 5');
    console.log(rows);
  } catch (e) {
    console.error(e);
  } finally {
    await connection.end();
  }
}

run();