const bcrypt = require('bcryptjs');
const mysql = require('mysql2/promise');

async function run() {
  const hash = await bcrypt.hash('Admin@123', 10);
  console.log("New Hash:", hash);
  const c = await mysql.createConnection({
    host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro'
  });
  await c.query('UPDATE company_users SET password_hash = ? WHERE email = ?', [hash, 'companyadmin@zyro.com']);
  console.log("Updated password for companyadmin@zyro.com");
  await c.end();
}
run();