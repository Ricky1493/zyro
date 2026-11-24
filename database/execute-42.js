const fs = require('fs');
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
    const spSql = fs.readFileSync('42_state_city_masters.sql', 'utf8');
    let cleanSql = spSql.replace(/DELIMITER \/\//g, '').replace(/DELIMITER ;/g, '');
    const statements = cleanSql.split('END //');
    
    for (let stmt of statements) {
      const trimmed = stmt.trim();
      if (trimmed) {
        let executeStmt = trimmed;
        if (executeStmt.includes('CREATE PROCEDURE')) {
            executeStmt += '\nEND';
        }
        console.log(`Executing: \n${executeStmt.substring(0, 50)}...`);
        await connection.query(executeStmt);
      }
    }
    
    console.log('Script executed successfully.');
  } catch (err) {
    console.error('Error executing SQL:', err);
  } finally {
    await connection.end();
  }
}
run();
