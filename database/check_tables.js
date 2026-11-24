const mysql = require('mysql2/promise');

async function check() {
  const conn = await mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'admin_zyro'
  });
  
  const [rows] = await conn.execute('SHOW TABLES');
  console.log(rows.map(r => Object.values(r)[0]).filter(t => t.includes('dealer') || t.includes('customer') || t.includes('commerce')));
  
  await conn.end();
}
check();
