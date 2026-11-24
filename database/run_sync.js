const mysql = require('mysql2/promise');
const fs = require('fs');
async function run() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro', multipleStatements: true
  });
  const sql = fs.readFileSync('sync_branding_sp.sql', 'utf8')
    .replace(/DELIMITER \/\//g, '')
    .replace(/DELIMITER ;/g, '')
    .split('//')
    .map(s => s.trim())
    .filter(s => s);
    
  for (let query of sql) {
    if (query) {
      await conn.query(query);
      console.log('Executed block');
    }
  }
  
  // Also run the last UPDATE query manually since it's after the DELIMITER //
  const lastQuery = "UPDATE company_branding b JOIN companies c ON b.company_id = c.id SET b.theme_color = c.theme_color;";
  await conn.query(lastQuery);
  console.log('Synced existing colors');
  
  await conn.end();
}
run();
