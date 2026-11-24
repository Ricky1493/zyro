const mysql = require('mysql2/promise');

async function check() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });
  
  const [rows] = await conn.execute('SHOW TABLES');
  const tables = rows.map(r => Object.values(r)[0]);
  console.log('Commerce Tables:');
  console.log(tables.filter(t => t.includes('customer') || t.includes('dealer') || t.includes('commerce')));
  
  await conn.end();
}
check();
