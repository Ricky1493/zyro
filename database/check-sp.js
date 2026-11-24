const mysql = require('mysql2/promise');
async function check() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });
  try {
    const [rows] = await c.query("SELECT PARAMETER_NAME, DATA_TYPE FROM information_schema.parameters WHERE SPECIFIC_NAME = 'sp_SaveCommerceConfig'");
    console.log(rows);
  } catch (err) {
    console.error(err);
  } finally {
    await c.end();
  }
}
check();
