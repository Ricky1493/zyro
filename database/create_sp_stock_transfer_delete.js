const mysql = require('mysql2/promise');

async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });
  
  await c.query(`
    DROP PROCEDURE IF EXISTS sp_StockTransfer_Delete;
    CREATE PROCEDURE sp_StockTransfer_Delete(
        IN p_company_id INT UNSIGNED,
        IN p_transfer_id INT UNSIGNED,
        IN p_user_id INT UNSIGNED
    )
    BEGIN
        DECLARE v_from_wh INT UNSIGNED;
        DECLARE v_to_wh INT UNSIGNED;
        DECLARE v_transfer_no VARCHAR(50);
        
        DECLARE done INT DEFAULT FALSE;
        DECLARE v_product_id INT UNSIGNED;
        DECLARE v_variant_id INT UNSIGNED;
        DECLARE v_quantity DECIMAL(18,4);
        
        DECLARE cur CURSOR FOR 
            SELECT product_id, variant_id, quantity 
            FROM stock_transfer_items 
            WHERE transfer_id = p_transfer_id;
            
        DECLARE CONTINUE HANDLER FOR NOT FOUND SET done = TRUE;

        SELECT from_warehouse_id, to_warehouse_id, transfer_number
        INTO v_from_wh, v_to_wh, v_transfer_no
        FROM stock_transfer_headers
        WHERE id = p_transfer_id AND company_id = p_company_id;

        IF v_transfer_no IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Transfer not found.';
        END IF;

        OPEN cur;
        read_loop: LOOP
            FETCH cur INTO v_product_id, v_variant_id, v_quantity;
            IF done THEN
                LEAVE read_loop;
            END IF;

            -- Reverse Transfer Out (add stock back to from_warehouse)
            CALL sp_Stock_AddLedgerAndUpdate(
                p_company_id, v_from_wh, v_product_id, v_variant_id,
                'Transfer Reversal', CONCAT(v_transfer_no, '-REV'), v_quantity, 0, 0, 'Transfer out reversal', p_user_id
            );

            -- Reverse Transfer In (remove stock from to_warehouse)
            CALL sp_Stock_AddLedgerAndUpdate(
                p_company_id, v_to_wh, v_product_id, v_variant_id,
                'Transfer Reversal', CONCAT(v_transfer_no, '-REV'), 0, v_quantity, 0, 'Transfer in reversal', p_user_id
            );
        END LOOP;
        CLOSE cur;

        DELETE FROM stock_transfer_items WHERE transfer_id = p_transfer_id;
        DELETE FROM stock_transfer_headers WHERE id = p_transfer_id;
    END;
  `);
  console.log('Created sp_StockTransfer_Delete!');
  await c.end();
}
run();
