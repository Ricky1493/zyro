const mysql = require('mysql2/promise');
const fs = require('fs');

async function executeSqlFile(connection, filename) {
  console.log(`Running ${filename}...`);
  let sql = fs.readFileSync(filename, 'utf8');
  const blocks = sql.split('//').map(s => s.trim()).filter(s => s.length > 0 && !s.startsWith('DELIMITER'));
  
  for (const block of blocks) {
    if (block) {
      await connection.query(block);
    }
  }
}

async function run() {
  try {
    const c = await mysql.createConnection({
      host: '50.7.144.138',
      user: 'zyro_us777',
      password: 'AdDsFn5_^6r4cubh',
      database: 'admin_zyro',
      multipleStatements: true
    });
    console.log("Connected to DB.");

    await executeSqlFile(c, '07_phase2_crm_tables.sql');
    await executeSqlFile(c, '08_phase2_crm_sp.sql');
    await executeSqlFile(c, '09_phase2_crm_leads_update.sql');

    console.log("Done!");
    await c.end();
  } catch(e) {
    console.error(e);
  }
}
run();
