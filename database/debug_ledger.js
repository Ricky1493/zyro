const mysql = require('mysql2/promise');
const fs = require('fs');

async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });
  console.log("Connected to DB.");

  try {
    // Check what's in the stock_ledger and warehouse_stock tables for debugging
    const [rows] = await c.query(`
      SELECT 
        sl.id,
        sl.transaction_type,
        sl.in_qty,
        sl.out_qty,
        sl.balance_qty,
        sl.transaction_date,
        ws.available_qty,
        ws.reserved_qty,
        (ws.available_qty - ws.reserved_qty) AS net_available
      FROM stock_ledger sl
      LEFT JOIN warehouse_stock ws 
        ON ws.company_id = sl.company_id 
        AND ws.warehouse_id = sl.warehouse_id 
        AND ws.product_id = sl.product_id
      ORDER BY sl.id DESC
      LIMIT 20
    `);
    console.log("Recent ledger entries vs actual stock:");
    console.table(rows);

    const [ws] = await c.query(`SELECT * FROM warehouse_stock LIMIT 20`);
    console.log("Warehouse stock rows:");
    console.table(ws);
  } catch (e) {
    console.error(e);
  }

  await c.end();
}
run();
