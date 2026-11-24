const mysql = require('mysql2/promise');
async function run() {
  const c = await mysql.createConnection({host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro'});
  try {
    await c.query(`
      ALTER TABLE stock_reservations
      ADD COLUMN reference_number VARCHAR(100) NULL AFTER order_id,
      ADD COLUMN released_qty DECIMAL(18,4) NOT NULL DEFAULT 0 AFTER reserved_qty,
      ADD COLUMN created_by INT UNSIGNED NULL,
      ADD COLUMN updated_by INT UNSIGNED NULL,
      ADD COLUMN updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;
    `);
    console.log("Columns added successfully!");
  } catch (e) {
    console.error(e);
  }
  c.end();
}
run();
