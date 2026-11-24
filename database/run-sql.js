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
    const spSql = fs.readFileSync('08_phase2_crm_sp.sql', 'utf8');
    
    // Remove DELIMITER commands
    let cleanSql = spSql.replace(/DELIMITER \/\//g, '').replace(/DELIMITER ;/g, '');
    
    // Split by END //
    const statements = cleanSql.split('END //');
    
    for (let stmt of statements) {
      const trimmed = stmt.trim();
      if (trimmed) {
        // Drop procedure if exists first based on CREATE PROCEDURE name
        const match = trimmed.match(/CREATE PROCEDURE\s+([a-zA-Z0-9_]+)/i);
        if (match) {
            const spName = match[1];
            console.log(`Dropping ${spName}...`);
            await connection.query(`DROP PROCEDURE IF EXISTS ${spName}`);
        }
      
        const executeStmt = trimmed + '\nEND';
        console.log(`Executing SP: \n${executeStmt.substring(0, 50)}...`);
        await connection.query(executeStmt);
      }
    }
    
    console.log('SPs executed successfully.');
  } catch (err) {
    console.error('Error executing SQL:', err);
  } finally {
    await connection.end();
  }
}

run();
