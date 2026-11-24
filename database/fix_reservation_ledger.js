const mysql = require('mysql2/promise');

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
    // Fix sp_Stock_AddReservationLedger to store net available (available_qty - reserved_qty) as balance
    await c.query(`DROP PROCEDURE IF EXISTS sp_Stock_AddReservationLedger`);
    await c.query(`
CREATE PROCEDURE sp_Stock_AddReservationLedger(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_transaction_type VARCHAR(50),
    IN p_reference_number VARCHAR(100),
    IN p_qty DECIMAL(18,4),
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_available DECIMAL(18,4) DEFAULT 0;
    DECLARE v_reserved DECIMAL(18,4) DEFAULT 0;
    DECLARE v_balance DECIMAL(18,4) DEFAULT 0;

    -- Read AFTER reserved_qty has been updated (so net available is already correct)
    SELECT COALESCE(available_qty, 0), COALESCE(reserved_qty, 0)
    INTO v_available, v_reserved
    FROM warehouse_stock
    WHERE company_id = p_company_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL))
    LIMIT 1;

    -- balance_qty = net available stock (total - reserved)
    SET v_balance = GREATEST(v_available - v_reserved, 0);

    INSERT INTO stock_ledger (
        company_id, warehouse_id, product_id, variant_id, transaction_type,
        reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_by
    ) VALUES (
        p_company_id, p_warehouse_id, p_product_id, p_variant_id, p_transaction_type,
        p_reference_number,
        CASE WHEN p_transaction_type = 'Reservation Release' THEN COALESCE(p_qty, 0) ELSE 0 END,
        CASE WHEN p_transaction_type = 'Reservation' THEN COALESCE(p_qty, 0) ELSE 0 END,
        v_balance, 0, p_remarks, p_user_id
    );
END
    `);
    console.log("sp_Stock_AddReservationLedger fixed!");

    // Also fix existing ledger entries to have correct balance
    // For Reservation entries, recalculate balance from warehouse_stock
    await c.query(`
      UPDATE stock_ledger sl
      JOIN warehouse_stock ws ON ws.company_id = sl.company_id 
        AND ws.warehouse_id = sl.warehouse_id 
        AND ws.product_id = sl.product_id
        AND (ws.variant_id = sl.variant_id OR (ws.variant_id IS NULL AND sl.variant_id IS NULL))
      SET sl.balance_qty = GREATEST(ws.available_qty - ws.reserved_qty, 0)
      WHERE sl.transaction_type IN ('Reservation', 'Reservation Release')
    `);
    console.log("Fixed existing Reservation ledger entries balance_qty!");

    // Show updated data
    const [rows] = await c.query(`
      SELECT id, transaction_type, in_qty, out_qty, balance_qty, transaction_date
      FROM stock_ledger ORDER BY id DESC LIMIT 20
    `);
    console.log("Updated ledger:");
    console.table(rows);

  } catch (e) {
    console.error(e);
  }

  await c.end();
}
run();
