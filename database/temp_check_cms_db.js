const mysql = require('mysql2/promise');
async function check() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });
  const [columns] = await conn.execute("DESCRIBE cms_banners");
  console.log('cms_banners columns:');
  console.log(JSON.stringify(columns, null, 2));

  const [sp] = await conn.execute("SHOW CREATE PROCEDURE sp_GetPublicCompanyConfig");
  console.log('\nsp_GetPublicCompanyConfig definition:');
  console.log(sp[0]['Create Procedure']);

  await conn.end();
}
check();
