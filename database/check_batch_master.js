const mysql = require('mysql2/promise');

async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });
  const [rows] = await c.query('DESCRIBE batch_master');
  console.table(rows);
  await c.end();
}
run();
