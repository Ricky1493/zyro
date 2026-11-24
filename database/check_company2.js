const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138', port: 3306,
    user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });

  try {
    // Discover all CMS/website related tables
    const [tables] = await connection.query(`
      SELECT TABLE_NAME, TABLE_ROWS 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = 'admin_zyro' 
      AND (TABLE_NAME LIKE '%cms%' OR TABLE_NAME LIKE '%banner%' OR TABLE_NAME LIKE '%blog%' 
        OR TABLE_NAME LIKE '%testimonial%' OR TABLE_NAME LIKE '%faq%' OR TABLE_NAME LIKE '%media%'
        OR TABLE_NAME LIKE '%homepage%' OR TABLE_NAME LIKE '%page%' OR TABLE_NAME LIKE '%social%'
        OR TABLE_NAME LIKE '%collection%' OR TABLE_NAME LIKE '%website%' OR TABLE_NAME LIKE '%branding%'
        OR TABLE_NAME LIKE '%gateway%' OR TABLE_NAME LIKE '%email_setting%' OR TABLE_NAME LIKE '%featured%')
      ORDER BY TABLE_NAME
    `);
    console.log('\n=== CMS/WEBSITE TABLES ===');
    console.table(tables);

    // Check each table for company 1 and company 2 data
    for (const t of tables) {
      const tableName = t.TABLE_NAME;
      try {
        // Check if company_id column exists
        const [cols] = await connection.query(`DESCRIBE \`${tableName}\``);
        const hasCompanyId = cols.some(c => c.Field === 'company_id');
        if (hasCompanyId) {
          const [c1] = await connection.query(`SELECT COUNT(*) as cnt FROM \`${tableName}\` WHERE company_id = 1`);
          const [c2] = await connection.query(`SELECT COUNT(*) as cnt FROM \`${tableName}\` WHERE company_id = 2`);
          console.log(`${tableName}: Company1=${c1[0].cnt} rows | Company2=${c2[0].cnt} rows`);
        }
      } catch(e) {}
    }

  } catch (e) {
    console.error(e.message);
  } finally {
    await connection.end();
  }
}

run();
