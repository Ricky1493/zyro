const mysql = require('mysql2/promise');

async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  // Check if variant_key exists
  const [cols] = await c.query(`
    SELECT column_name, extra 
    FROM information_schema.columns
    WHERE table_schema = DATABASE() 
      AND table_name = 'warehouse_stock'
      AND column_name = 'variant_key'
  `);

  if (cols.length === 0) {
    console.log('variant_key does not exist — adding as plain column...');
    await c.query(`ALTER TABLE warehouse_stock ADD COLUMN variant_key INT UNSIGNED NOT NULL DEFAULT 0`);
    await c.query(`UPDATE warehouse_stock SET variant_key = COALESCE(variant_id, 0)`);
    console.log('Done!');
  } else if (cols[0].extra && cols[0].extra.includes('VIRTUAL GENERATED')) {
    console.log('variant_key exists as GENERATED — converting to regular column...');
    await c.query(`ALTER TABLE warehouse_stock MODIFY COLUMN variant_key INT UNSIGNED NOT NULL DEFAULT 0`);
    await c.query(`UPDATE warehouse_stock SET variant_key = COALESCE(variant_id, 0)`);
    console.log('Done!');
  } else {
    console.log('variant_key exists as:', cols[0].extra || 'regular column — no action needed');
  }

  await c.end();
}
run();
