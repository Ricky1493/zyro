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
    const [rows] = await connection.query("SHOW TABLES LIKE '%state%'");
    const [rows2] = await connection.query("SHOW TABLES LIKE '%city%'");
    console.log(rows.map(r => Object.values(r)[0]), rows2.map(r => Object.values(r)[0]));
  } catch (err) {
    console.error(err);
  } finally {
    connection.end();
  }
}
run();
