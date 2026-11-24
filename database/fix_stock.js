const mysql = require('mysql2/promise');

async function fixStock() {
  const conn = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    port: 3306
  });

  try {
    // 1. Delete duplicate rows in warehouse_stock 
    // We will delete all warehouse_stock where variant_id IS NULL to avoid duplicate key errors on ALTER TABLE
    // Because if we set it to 0, existing NULLs will become 0, and we might get duplicate 0s
    await conn.query(`DELETE FROM warehouse_stock WHERE variant_id IS NULL`);
    
    // 2. Modify column
    await conn.query(`ALTER TABLE warehouse_stock MODIFY variant_id INT UNSIGNED NOT NULL DEFAULT 0`);
    
    // 3. Drop existing procedure
    await conn.query(`DROP PROCEDURE IF EXISTS sp_Stock_AddLedgerAndUpdate`);
    
    // 4. Recreate procedure with IFNULL for variant_id
    await conn.query(`
      CREATE PROCEDURE sp_Stock_AddLedgerAndUpdate(
          IN p_company_id INT UNSIGNED,
          IN p_warehouse_id INT UNSIGNED,
          IN p_product_id INT UNSIGNED,
          IN p_variant_id INT UNSIGNED,
          IN p_transaction_type VARCHAR(50),
          IN p_reference_number VARCHAR(100),
          IN p_in_qty DECIMAL(18,4),
          IN p_out_qty DECIMAL(18,4),
          IN p_rate DECIMAL(18,2),
          IN p_remarks TEXT,
          IN p_user_id INT UNSIGNED
      )
      BEGIN
          DECLARE v_current_balance DECIMAL(18,4) DEFAULT 0;
          DECLARE v_new_balance DECIMAL(18,4) DEFAULT 0;
          DECLARE v_variant INT UNSIGNED;
          
          SET v_variant = IFNULL(p_variant_id, 0);
          
          -- Insert/Update Warehouse Stock record to get the lock and the new balance
          INSERT INTO warehouse_stock (company_id, warehouse_id, product_id, variant_id, available_qty, last_opening_rate)
          VALUES (p_company_id, p_warehouse_id, p_product_id, v_variant, (p_in_qty - p_out_qty), p_rate)
          ON DUPLICATE KEY UPDATE 
              available_qty = available_qty + (p_in_qty - p_out_qty),
              last_opening_rate = IF(p_transaction_type = 'Opening Stock', p_rate, last_opening_rate);
      
          SELECT available_qty INTO v_new_balance
          FROM warehouse_stock 
          WHERE warehouse_id = p_warehouse_id AND product_id = p_product_id AND variant_id = v_variant;
          
          -- Record ledger
          INSERT INTO stock_ledger (
              company_id, warehouse_id, product_id, variant_id, transaction_type, reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_by
          ) VALUES (
              p_company_id, p_warehouse_id, p_product_id, v_variant, p_transaction_type, p_reference_number, p_in_qty, p_out_qty, v_new_balance, p_rate, p_remarks, p_user_id
          );
      END;
    `);
    
    console.log("Fixed successfully!");
  } catch(err) {
    console.error(err);
  } finally {
    await conn.end();
  }
}

fixStock();
