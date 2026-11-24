const mysql = require('mysql2/promise');
const fs = require('fs');

async function run() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro', multipleStatements: false
  });

  try {
    const sql = fs.readFileSync('08_phase2_crm_sp.sql', 'utf8');

    // Split the file into statements separated by 'END //'
    // Each statement ends with exactly 'END //' on its own
    const statements = [];
    let current = '';
    const lines = sql.split('\n');

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed === 'DELIMITER //' || trimmed === 'DELIMITER ;') continue;

      if (trimmed === 'END //') {
        current += '\nEND';
        statements.push(current.trim());
        current = '';
      } else {
        current += '\n' + line;
      }
    }

    let created = 0, failed = 0;

    for (const stmt of statements) {
      const trimmed = stmt.trim();
      if (!trimmed) continue;

      // Handle DROP PROCEDURE IF EXISTS (standalone statement)
      if (trimmed.toUpperCase().startsWith('DROP PROCEDURE')) {
        try {
          await conn.query(trimmed.replace(/\s*\/\/\s*$/, '').trim());
        } catch(e) { /* ignore */ }
        continue;
      }

      // Handle CREATE PROCEDURE
      if (trimmed.toUpperCase().includes('CREATE PROCEDURE')) {
        const nameMatch = trimmed.match(/CREATE\s+PROCEDURE\s+(\w+)/i);
        const spName = nameMatch ? nameMatch[1] : 'unknown';

        // Extract just the CREATE PROCEDURE ... END block
        // Find from CREATE PROCEDURE to the END we appended
        const createIdx = trimmed.toUpperCase().indexOf('CREATE PROCEDURE');
        const spBody = trimmed.substring(createIdx);

        try {
          await conn.query(`DROP PROCEDURE IF EXISTS ${spName}`);
          await conn.query(spBody);
          console.log(`  ✅ Created: ${spName}`);
          created++;
        } catch (e) {
          console.log(`  ❌ Failed ${spName}: ${e.message.substring(0, 120)}`);
          failed++;
        }
        continue;
      }
    }

    console.log(`\nDone. Created: ${created}, Failed: ${failed}`);

    // Verify key SPs exist
    const [check] = await conn.query(
      "SELECT ROUTINE_NAME FROM information_schema.ROUTINES WHERE ROUTINE_SCHEMA = 'admin_zyro' AND ROUTINE_NAME LIKE 'sp_Crm%' ORDER BY ROUTINE_NAME"
    );
    console.log('\nCRM SPs in DB:');
    check.forEach(r => console.log(' -', r.ROUTINE_NAME));

  } catch (e) {
    console.error('Fatal:', e.message);
  } finally {
    await conn.end();
  }
}

run();
