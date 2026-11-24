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
    // 1. Delete duplicate rows in warehouse_stock, keep only the latest one for each product
    // Or simpler: just delete the ones with available_qty = 0 if they exist.
    // Let's just create a temporary table, keep max ID, and delete others
    await conn.query(`
        DELETE t1 FROM warehouse_stock t1
        INNER JOIN warehouse_stock t2 
        WHERE t1.id < t2.id 
          AND t1.warehouse_id = t2.warehouse_id 
          AND t1.product_id = t2.product_id 
          AND (t1.variant_id IS NULL AND t2.variant_id IS NULL)
    `);

    // 2. Drop existing procedure
    await conn.query(`DROP PROCEDURE IF EXISTS sp_Stock_AddLedgerAndUpdate`);
    
    // 3. Recreate procedure with proper IF NULL logic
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
          DECLARE v_new_balance DECIMAL(18,4) DEFAULT 0;
          
          IF p_variant_id IS NULL THEN
              UPDATE warehouse_stock 
              SET available_qty = available_qty + (p_in_qty - p_out_qty),
                  last_opening_rate = IF(p_transaction_type = 'Opening Stock', p_rate, last_opening_rate)
              WHERE warehouse_id = p_warehouse_id AND product_id = p_product_id AND variant_id IS NULL;
              
              IF ROW_COUNT() = 0 THEN
                  INSERT INTO warehouse_stock (company_id, warehouse_id, product_id, variant_id, available_qty, last_opening_rate)
                  VALUES (p_company_id, p_warehouse_id, p_product_id, NULL, (p_in_qty - p_out_qty), p_rate);
              END IF;
              
              SELECT available_qty INTO v_new_balance
              FROM warehouse_stock 
              WHERE warehouse_id = p_warehouse_id AND product_id = p_product_id AND variant_id IS NULL LIMIT 1;
          ELSE
              UPDATE warehouse_stock 
              SET available_qty = available_qty + (p_in_qty - p_out_qty),
                  last_opening_rate = IF(p_transaction_type = 'Opening Stock', p_rate, last_opening_rate)
              WHERE warehouse_id = p_warehouse_id AND product_id = p_product_id AND variant_id = p_variant_id;
              
              IF ROW_COUNT() = 0 THEN
                  INSERT INTO warehouse_stock (company_id, warehouse_id, product_id, variant_id, available_qty, last_opening_rate)
                  VALUES (p_company_id, p_warehouse_id, p_product_id, p_variant_id, (p_in_qty - p_out_qty), p_rate);
              END IF;
              
              SELECT available_qty INTO v_new_balance
              FROM warehouse_stock 
              WHERE warehouse_id = p_warehouse_id AND product_id = p_product_id AND variant_id = p_variant_id LIMIT 1;
          END IF;
          
          -- Record ledger
          INSERT INTO stock_ledger (
              company_id, warehouse_id, product_id, variant_id, transaction_type, reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_by
          ) VALUES (
              p_company_id, p_warehouse_id, p_product_id, p_variant_id, p_transaction_type, p_reference_number, p_in_qty, p_out_qty, v_new_balance, p_rate, p_remarks, p_user_id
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
