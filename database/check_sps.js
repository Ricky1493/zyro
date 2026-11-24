const mysql = require('mysql2/promise');

async function check() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });
  
  const [rows] = await conn.execute("SHOW PROCEDURE STATUS WHERE Db = 'admin_zyro'");
  const sps = rows.map(r => r.Name);
  console.log('Commerce SPs:');
  console.log(sps.filter(t => t.includes('Customer') || t.includes('Dealer') || t.includes('Commerce')));
  
  await conn.end();
}
check();
