USE admin_zyro;

-- ── 1. RETURN SAVE (CREATE / UPDATE) ─────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Return_Save;
CREATE PROCEDURE sp_Commerce_Return_Save(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_order_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_reason TEXT,
    IN p_total_qty INT,
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_return_number VARCHAR(50)
)
BEGIN
    DECLARE v_new_number VARCHAR(50);
    
    IF p_id = 0 OR p_id IS NULL THEN
        -- Generate return number (RTN-YYYYMMDD-XXXX)
        SET v_new_number = CONCAT('RTN-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
        
        INSERT INTO returns (
            company_id, return_number, order_id, return_date,
            reason, total_qty, status, remarks, created_by, updated_by
        ) VALUES (
            p_company_id, v_new_number, p_order_id, NOW(),
            p_reason, p_total_qty, COALESCE(p_status, 'Pending'), p_remarks, p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
        SET p_return_number = v_new_number;
    ELSE
        UPDATE returns SET
            status = COALESCE(p_status, status),
            reason = COALESCE(p_reason, reason),
            total_qty = COALESCE(p_total_qty, total_qty),
            remarks = COALESCE(p_remarks, remarks),
            updated_by = p_user_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = p_id AND company_id = p_company_id;
        
        SET p_new_id = p_id;
        SELECT return_number INTO p_return_number FROM returns WHERE id = p_id;
    END IF;
END;

-- ── 2. RETURN ITEM ADD ───────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_ReturnItem_Add;
CREATE PROCEDURE sp_Commerce_ReturnItem_Add(
    IN p_return_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_quantity INT,
    IN p_condition VARCHAR(50),
    IN p_remarks TEXT
)
BEGIN
    INSERT INTO return_items (
        return_id, product_id, variant_id, quantity_returned, `condition`, remarks
    ) VALUES (
        p_return_id, p_product_id, NULLIF(p_variant_id, 0), p_quantity, p_condition, p_remarks
    );
END;

-- ── 3. RETURN GET BY ID ──────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Return_GetById;
CREATE PROCEDURE sp_Commerce_Return_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    -- Result Set 1: Header
    SELECT r.*, o.order_number, o.order_type, o.order_date,
           c.customer_name, d.dealer_name
    FROM returns r
    JOIN orders o ON r.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE r.id = p_id AND r.company_id = p_company_id AND r.is_deleted = 0;

    -- Result Set 2: Items
    SELECT ri.*, p.product_name, p.sku, 
           CONCAT(pv.attribute_name, ' - ', pv.attribute_value) AS variant_name
    FROM return_items ri
    JOIN products p ON ri.product_id = p.id
    LEFT JOIN product_variants pv ON ri.variant_id = pv.id
    WHERE ri.return_id = p_id;
END;

-- ── 4. RETURN GET ALL (LIST) ─────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Return_GetAll;
CREATE PROCEDURE sp_Commerce_Return_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_order_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_status IS NULL THEN SET p_status = ''; END IF;

    -- Count total
    SELECT COUNT(*) AS total_count
    FROM returns r
    JOIN orders o ON r.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE r.company_id = p_company_id AND r.is_deleted = 0
      AND (p_status = '' OR r.status = p_status)
      AND (p_order_id IS NULL OR p_order_id = 0 OR r.order_id = p_order_id)
      AND (p_search = '' OR r.return_number LIKE CONCAT('%', p_search, '%')
           OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%'));

    -- Paginated
    SELECT r.*, o.order_number, o.order_type,
           c.customer_name, d.dealer_name
    FROM returns r
    JOIN orders o ON r.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE r.company_id = p_company_id AND r.is_deleted = 0
      AND (p_status = '' OR r.status = p_status)
      AND (p_order_id IS NULL OR p_order_id = 0 OR r.order_id = p_order_id)
      AND (p_search = '' OR r.return_number LIKE CONCAT('%', p_search, '%')
           OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%'))
    ORDER BY r.return_date DESC, r.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;

-- ── 5. RETURN UPDATE STATUS ──────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Return_UpdateStatus;
CREATE PROCEDURE sp_Commerce_Return_UpdateStatus(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_old_status VARCHAR(50);
    DECLARE v_order_id INT UNSIGNED;
    DECLARE v_dealer_id INT UNSIGNED;
    DECLARE v_net_amount DECIMAL(18,2);

    SELECT status, order_id INTO v_old_status, v_order_id 
    FROM returns 
    WHERE id = p_id AND company_id = p_company_id;

    IF v_old_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Return not found or unauthorized.';
    END IF;

    -- Update return record
    UPDATE returns 
    SET status = p_status, 
        remarks = CONCAT(COALESCE(remarks, ''), '\n', p_status, ' Remarks: ', COALESCE(p_remarks, '')),
        updated_by = p_user_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id;

    -- If approved/completed, restock inventory and handle dealer credit
    IF p_status IN ('Approved', 'Completed') AND v_old_status NOT IN ('Approved', 'Completed') THEN
        -- 1. Restock Inventory
        UPDATE products p
        JOIN return_items ri ON ri.product_id = p.id
        SET p.stock_quantity = p.stock_quantity + ri.quantity_returned
        WHERE ri.return_id = p_id;

        UPDATE product_variants pv
        JOIN return_items ri ON ri.variant_id = pv.id
        SET pv.stock_quantity = pv.stock_quantity + ri.quantity_returned
        WHERE ri.return_id = p_id;

        -- 2. Dealer Refund/Credit Logic
        -- Check if it was a Dealer Order
        SELECT dealer_id, net_amount INTO v_dealer_id, v_net_amount
        FROM orders WHERE id = v_order_id AND order_type = 'Dealer Order';
        
        IF v_dealer_id IS NOT NULL THEN
            -- In a real scenario, we would calculate the exact refund value of the returned items.
            -- For this phase, we add a remark on the order that the dealer ledger should be credited.
            -- We don't have a formal ledger_entries table in this DB schema.
            UPDATE orders SET remarks = CONCAT(COALESCE(remarks, ''), '\nNote: Return ', p_id, ' processed. Please issue refund/credit for Dealer.')
            WHERE id = v_order_id;
        END IF;
    END IF;
END;
