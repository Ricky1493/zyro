const mysql = require('mysql2/promise');
const fs = require('fs');

async function executeSqlFile(connection, filename) {
  console.log(`Running ${filename}...`);
  let sql = fs.readFileSync(filename, 'utf8');
  const blocks = sql.split('$$').map(s => s.trim()).filter(s => s.length > 0 && !s.startsWith('DELIMITER'));
  
  for (const block of blocks) {
    if (block) {
      try {
        await connection.query(block);
      } catch (e) {
        console.error("Failed on block: ", block.substring(0, 50));
        console.error(e);
      }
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
    
    console.log("Running SPs...");
    await executeSqlFile(c, '28_phase8_inventory_sp.sql');

    console.log("Done!");
    await c.end();
  } catch(e) {
    console.error(e);
  }
}
run();