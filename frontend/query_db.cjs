const mysql = require('mysql2/promise');
async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro'
  });
  const [rows] = await c.query('SELECT * FROM company_users WHERE company_id=1');
  console.log(rows);
  await c.end();
}
run();