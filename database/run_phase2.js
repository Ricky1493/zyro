const mysql = require('mysql2/promise');
const fs = require('fs');

async function executeSqlBlock(connection, sql) {
  // Strip DELIMITER statements and normalize
  let normalized = sql
    .replace(/DELIMITER \/\//gi, '')
    .replace(/DELIMITER ;/gi, '')
    .replace(/\/\//g, ';');
  
  // Split by semicolons for non-SP statements  
  const statements = normalized.split(';').map(s => s.trim()).filter(s => s.length > 5);
  for (const stmt of statements) {
    try {
      await connection.query(stmt + ';');
    } catch (e) {
      if (e.code === 'ER_DUP_FIELDNAME') {
        console.log(`  [SKIP] Column already exists: ${e.sqlMessage}`);
      } else if (e.code === 'ER_TABLE_EXISTS_ERROR') {
        console.log(`  [SKIP] Table already exists`);
      } else {
        throw e;
      }
    }
  }
}

async function executeSPFile(connection, filename) {
  console.log(`Running SPs from ${filename}...`);
  let sql = fs.readFileSync(filename, 'utf8');
  
  // Handle DELIMITER // style
  if (sql.includes('DELIMITER')) {
    sql = sql.replace(/DELIMITER \/\//gi, '').replace(/DELIMITER ;/gi, '');
    const blocks = sql.split('//').map(s => s.trim()).filter(s => s.length > 5);
    for (const block of blocks) {
      try {
        await connection.query(block + ';');
      } catch (e) {
        if (e.code !== 'ER_SP_ALREADY_EXISTS') throw e;
        console.log(`  [SKIP] SP already exists`);
      }
    }
  } else {
    // Handle DELIMITER $$ style  
    const blocks = sql.split('$$').map(s => s.trim()).filter(s => s.length > 5);
    for (const block of blocks) {
      try {
        await connection.query(block + ';');
      } catch (e) {
        if (e.code !== 'ER_SP_ALREADY_EXISTS') throw e;
      }
    }
  }
}

async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: false
  });
  console.log('Connected.');

  try {
    // Phase 2 Tables (safe)
    console.log('\n[Phase 2] Tables...');
    const tables2 = fs.readFileSync('07_phase2_crm_tables.sql', 'utf8');
    await executeSqlBlock(c, tables2);

    // Phase 2 SPs
    console.log('[Phase 2] Stored Procedures...');
    await executeSPFile(c, '08_phase2_crm_sp.sql');

    // Phase 2 column additions (skip if exists)
    console.log('[Phase 2] Column additions...');
    const updates2 = fs.readFileSync('09_phase2_crm_leads_update.sql', 'utf8');
    await executeSqlBlock(c, updates2);

    console.log('\n✅ Phase 2 complete!');
  } catch (e) {
    console.error('❌ Error:', e.message || e);
  } finally {
    await c.end();
  }
}
run();
