USE admin_zyro;

-- =====================================================================================
-- Phase 8: Inventory Management & Stock Control Stored Procedures
-- =====================================================================================

DROP PROCEDURE IF EXISTS sp_Warehouse_Save;
$$
CREATE PROCEDURE sp_Warehouse_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_code VARCHAR(50),
    IN p_warehouse_name VARCHAR(150),
    IN p_contact_person VARCHAR(100),
    IN p_mobile VARCHAR(20),
    IN p_email VARCHAR(100),
    IN p_address TEXT,
    IN p_status VARCHAR(50),
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED
)
BEGIN
    IF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO warehouses (
            company_id, warehouse_code, warehouse_name, contact_person,
            mobile, email, address, status, created_by, updated_by
        ) VALUES (
            p_company_id, p_warehouse_code, p_warehouse_name, p_contact_person,
            p_mobile, p_email, p_address, COALESCE(NULLIF(p_status, ''), 'Active'),
            p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE warehouses
        SET warehouse_code = p_warehouse_code,
            warehouse_name = p_warehouse_name,
            contact_person = p_contact_person,
            mobile = p_mobile,
            email = p_email,
            address = p_address,
            status = COALESCE(NULLIF(p_status, ''), status),
            updated_by = p_user_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_Warehouse_GetAll;
$$
CREATE PROCEDURE sp_Warehouse_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET p_page = GREATEST(COALESCE(p_page, 1), 1);
    SET p_page_size = GREATEST(COALESCE(p_page_size, 20), 1);
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM warehouses
    WHERE company_id = p_company_id
      AND (COALESCE(p_search, '') = ''
           OR warehouse_name LIKE CONCAT('%', p_search, '%')
           OR warehouse_code LIKE CONCAT('%', p_search, '%'))
      AND (COALESCE(p_status, '') = '' OR status = p_status);

    SELECT *
    FROM warehouses
    WHERE company_id = p_company_id
      AND (COALESCE(p_search, '') = ''
           OR warehouse_name LIKE CONCAT('%', p_search, '%')
           OR warehouse_code LIKE CONCAT('%', p_search, '%'))
      AND (COALESCE(p_status, '') = '' OR status = p_status)
    ORDER BY warehouse_name ASC
    LIMIT p_page_size OFFSET v_offset;
END;
$$

DROP PROCEDURE IF EXISTS sp_Warehouse_GetById;
$$
CREATE PROCEDURE sp_Warehouse_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT *
    FROM warehouses
    WHERE company_id = p_company_id AND id = p_id
    LIMIT 1;
END;
$$

DROP PROCEDURE IF EXISTS sp_Stock_AddLedgerAndUpdate;
$$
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
    DECLARE v_negative_allowed TINYINT(1) DEFAULT 0;

    SELECT COALESCE(i.inv_negative_stock, c.inv_negative_stock, 0)
    INTO v_negative_allowed
    FROM companies co
    LEFT JOIN inventory_settings i ON i.company_id = co.id
    LEFT JOIN commerce_config c ON c.company_id = co.id
    WHERE co.id = p_company_id
    LIMIT 1;

    SELECT COALESCE(available_qty, 0)
    INTO v_current_balance
    FROM warehouse_stock
    WHERE company_id = p_company_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL))
    LIMIT 1;

    SET v_new_balance = v_current_balance + COALESCE(p_in_qty, 0) - COALESCE(p_out_qty, 0);

    IF v_new_balance < 0 AND COALESCE(v_negative_allowed, 0) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient stock for this inventory transaction.';
    END IF;

    INSERT INTO warehouse_stock (
        company_id, warehouse_id, product_id, variant_id, available_qty, reserved_qty, defective_qty, last_opening_rate
    ) VALUES (
        p_company_id, p_warehouse_id, p_product_id, p_variant_id,
        v_new_balance, 0, 0, COALESCE(p_rate, 0)
    )
    ON DUPLICATE KEY UPDATE
        available_qty = v_new_balance,
        last_opening_rate = CASE
            WHEN p_transaction_type = 'Opening Stock' AND COALESCE(p_rate, 0) > 0 THEN p_rate
            ELSE last_opening_rate
        END;

    INSERT INTO stock_ledger (
        company_id, warehouse_id, product_id, variant_id, transaction_type,
        reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_by
    ) VALUES (
        p_company_id, p_warehouse_id, p_product_id, p_variant_id, p_transaction_type,
        p_reference_number, COALESCE(p_in_qty, 0), COALESCE(p_out_qty, 0),
        v_new_balance, COALESCE(p_rate, 0), p_remarks, p_user_id
    );
END;
$$

DROP PROCEDURE IF EXISTS sp_Stock_AddReservationLedger;
$$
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

    -- Read AFTER reserved_qty has been updated (called after UPDATE in sp_stock_reserve/sp_stock_release)
    -- balance_qty = net available stock = total physical stock - reserved
    SELECT COALESCE(available_qty, 0), COALESCE(reserved_qty, 0)
    INTO v_available, v_reserved
    FROM warehouse_stock
    WHERE company_id = p_company_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL))
    LIMIT 1;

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
END;
$$

DROP PROCEDURE IF EXISTS sp_OpeningStock_Save;
$$
CREATE PROCEDURE sp_OpeningStock_Save(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_qty DECIMAL(18,4),
    IN p_rate DECIMAL(18,2),
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED
)
BEGIN
    CALL sp_Stock_AddLedgerAndUpdate(
        p_company_id, p_warehouse_id, p_product_id, NULLIF(p_variant_id, 0),
        'Opening Stock', 'OPENING', COALESCE(p_qty, 0), 0, COALESCE(p_rate, 0),
        p_remarks, p_user_id
    );
END;
$$

DROP PROCEDURE IF EXISTS sp_OpeningStock_History;
$$
CREATE PROCEDURE sp_OpeningStock_History(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET p_page = GREATEST(COALESCE(p_page, 1), 1);
    SET p_page_size = GREATEST(COALESCE(p_page_size, 20), 1);
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM stock_ledger
    WHERE company_id = p_company_id
      AND transaction_type = 'Opening Stock'
      AND (COALESCE(p_warehouse_id, 0) = 0 OR warehouse_id = p_warehouse_id);

    SELECT sl.*, w.warehouse_name, p.product_name, p.sku
    FROM stock_ledger sl
    JOIN warehouses w ON w.id = sl.warehouse_id
    JOIN products p ON p.id = sl.product_id
    WHERE sl.company_id = p_company_id
      AND sl.transaction_type = 'Opening Stock'
      AND (COALESCE(p_warehouse_id, 0) = 0 OR sl.warehouse_id = p_warehouse_id)
    ORDER BY sl.transaction_date DESC, sl.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;
$$

DROP PROCEDURE IF EXISTS sp_stock_reserve;
$$
CREATE PROCEDURE sp_stock_reserve(
    IN p_company_id INT UNSIGNED,
    IN p_order_id INT UNSIGNED,
    IN p_reference_number VARCHAR(100),
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_qty DECIMAL(18,4),
    IN p_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_management TINYINT(1) DEFAULT 1;
    DECLARE v_reservation TINYINT(1) DEFAULT 0;
    DECLARE v_negative_allowed TINYINT(1) DEFAULT 0;
    DECLARE v_on_hand DECIMAL(18,4) DEFAULT 0;
    DECLARE v_reserved DECIMAL(18,4) DEFAULT 0;

    SELECT COALESCE(i.inv_management, c.inv_management, 1),
           COALESCE(i.inv_stock_reservation, c.inv_stock_reservation, 0),
           COALESCE(i.inv_negative_stock, c.inv_negative_stock, 0)
    INTO v_management, v_reservation, v_negative_allowed
    FROM companies co
    LEFT JOIN inventory_settings i ON i.company_id = co.id
    LEFT JOIN commerce_config c ON c.company_id = co.id
    WHERE co.id = p_company_id
    LIMIT 1;

    IF COALESCE(v_management, 1) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Inventory management is disabled.';
    END IF;

    IF COALESCE(v_reservation, 0) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Stock reservation is disabled.';
    END IF;

    SELECT COALESCE(available_qty, 0), COALESCE(reserved_qty, 0)
    INTO v_on_hand, v_reserved
    FROM warehouse_stock
    WHERE company_id = p_company_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL))
    LIMIT 1;

    IF (v_on_hand - v_reserved) < COALESCE(p_qty, 0) AND COALESCE(v_negative_allowed, 0) = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Insufficient available stock to reserve.';
    END IF;

    UPDATE warehouse_stock
    SET reserved_qty = reserved_qty + COALESCE(p_qty, 0)
    WHERE company_id = p_company_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL));

    IF ROW_COUNT() = 0 THEN
        INSERT INTO warehouse_stock (
            company_id, warehouse_id, product_id, variant_id, available_qty, reserved_qty
        ) VALUES (
            p_company_id, p_warehouse_id, p_product_id, p_variant_id, 0, COALESCE(p_qty, 0)
        );
    END IF;

    INSERT INTO stock_reservations (
        company_id, order_id, reference_number, warehouse_id, product_id,
        variant_id, reserved_qty, released_qty, status, created_by, updated_by
    ) VALUES (
        p_company_id, p_order_id, p_reference_number, p_warehouse_id, p_product_id,
        p_variant_id, COALESCE(p_qty, 0), 0, 'Reserved', p_user_id, p_user_id
    );

    CALL sp_Stock_AddReservationLedger(
        p_company_id, p_warehouse_id, p_product_id, p_variant_id, 'Reservation',
        p_reference_number, p_qty, 'Stock reserved for order', p_user_id
    );
END;
$$

DROP PROCEDURE IF EXISTS sp_stock_release;
$$
CREATE PROCEDURE sp_stock_release(
    IN p_company_id INT UNSIGNED,
    IN p_order_id INT UNSIGNED,
    IN p_reference_number VARCHAR(100),
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_qty DECIMAL(18,4),
    IN p_release_status VARCHAR(50),
    IN p_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_reservation_id INT UNSIGNED DEFAULT NULL;
    DECLARE v_open_qty DECIMAL(18,4) DEFAULT 0;
    DECLARE v_release_qty DECIMAL(18,4) DEFAULT 0;

    SELECT id, reserved_qty - released_qty
    INTO v_reservation_id, v_open_qty
    FROM stock_reservations
    WHERE company_id = p_company_id
      AND order_id = p_order_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL))
      AND status = 'Reserved'
      AND reserved_qty > released_qty
    ORDER BY id ASC
    LIMIT 1;

    IF v_reservation_id IS NOT NULL THEN
        SET v_release_qty = LEAST(COALESCE(p_qty, v_open_qty), v_open_qty);

        UPDATE stock_reservations
        SET released_qty = released_qty + v_release_qty,
            status = CASE
                WHEN released_qty + v_release_qty >= reserved_qty THEN COALESCE(NULLIF(p_release_status, ''), 'Released')
                ELSE 'Reserved'
            END,
            updated_by = p_user_id
        WHERE id = v_reservation_id;

        UPDATE warehouse_stock
        SET reserved_qty = GREATEST(reserved_qty - v_release_qty, 0)
        WHERE company_id = p_company_id
          AND warehouse_id = p_warehouse_id
          AND product_id = p_product_id
          AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL));

        CALL sp_Stock_AddReservationLedger(
            p_company_id, p_warehouse_id, p_product_id, p_variant_id, 'Reservation Release',
            p_reference_number, v_release_qty, 'Reserved stock released', p_user_id
        );
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_stock_reservation_list;
$$
CREATE PROCEDURE sp_stock_reservation_list(
    IN p_company_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET p_page = GREATEST(COALESCE(p_page, 1), 1);
    SET p_page_size = GREATEST(COALESCE(p_page_size, 20), 1);
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM stock_reservations
    WHERE company_id = p_company_id
      AND (COALESCE(p_status, '') = '' OR status = p_status);

    SELECT
        sr.id, sr.order_id, sr.warehouse_id, sr.product_id, sr.variant_id,
        sr.reserved_qty, sr.released_qty, sr.status, sr.reference_number, sr.created_at,
        w.warehouse_name,
        p.product_name, p.sku,
        o.order_number,
        COALESCE(ws.available_qty, 0) AS total_stock,
        COALESCE(ws.reserved_qty, 0) AS total_reserved,
        GREATEST(COALESCE(ws.available_qty, 0) - COALESCE(ws.reserved_qty, 0), 0) AS available_stock
    FROM stock_reservations sr
    JOIN warehouses w ON w.id = sr.warehouse_id
    JOIN products p ON p.id = sr.product_id
    LEFT JOIN orders o ON o.id = sr.order_id
    LEFT JOIN warehouse_stock ws ON ws.company_id = sr.company_id
        AND ws.warehouse_id = sr.warehouse_id
        AND ws.product_id = sr.product_id
        AND (ws.variant_id = sr.variant_id OR (ws.variant_id IS NULL AND sr.variant_id IS NULL))
    WHERE sr.company_id = p_company_id
      AND (COALESCE(p_status, '') = '' OR sr.status = p_status)
    ORDER BY sr.created_at DESC, sr.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;
$$

DROP PROCEDURE IF EXISTS sp_Stock_DispatchItem;
$$
CREATE PROCEDURE sp_Stock_DispatchItem(
    IN p_company_id INT UNSIGNED,
    IN p_order_id INT UNSIGNED,
    IN p_dispatch_number VARCHAR(100),
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_qty DECIMAL(18,4),
    IN p_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_management TINYINT(1) DEFAULT 1;
    DECLARE v_reservation TINYINT(1) DEFAULT 0;
    DECLARE v_warehouse_id INT UNSIGNED DEFAULT NULL;

    SELECT COALESCE(i.inv_management, c.inv_management, 1),
           COALESCE(i.inv_stock_reservation, c.inv_stock_reservation, 0)
    INTO v_management, v_reservation
    FROM companies co
    LEFT JOIN inventory_settings i ON i.company_id = co.id
    LEFT JOIN commerce_config c ON c.company_id = co.id
    WHERE co.id = p_company_id
    LIMIT 1;

    IF COALESCE(v_management, 1) = 1 THEN
        SET v_warehouse_id = NULLIF(p_warehouse_id, 0);

        IF v_warehouse_id IS NULL THEN
            SELECT MIN(id)
            INTO v_warehouse_id
            FROM warehouses
            WHERE company_id = p_company_id AND status = 'Active';
        END IF;

        IF v_warehouse_id IS NULL THEN
            SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active warehouse is required to dispatch stock.';
        END IF;

        IF COALESCE(v_reservation, 0) = 1 THEN
            CALL sp_stock_release(
                p_company_id, p_order_id, p_dispatch_number, v_warehouse_id,
                p_product_id, NULLIF(p_variant_id, 0), p_qty, 'Fulfilled', p_user_id
            );
        END IF;

        CALL sp_Stock_AddLedgerAndUpdate(
            p_company_id, v_warehouse_id, p_product_id, NULLIF(p_variant_id, 0),
            'Dispatch', p_dispatch_number, 0, p_qty, 0,
            CONCAT('Stock deducted on dispatch for order ', p_order_id),
            p_user_id
        );
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_Save;
$$
CREATE PROCEDURE sp_Commerce_Dispatch_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    INOUT p_dispatch_number VARCHAR(50),
    IN p_order_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_dispatch_date DATETIME,
    IN p_courier_name VARCHAR(150),
    IN p_tracking_number VARCHAR(150),
    IN p_remarks TEXT,
    IN p_status VARCHAR(50),
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_warehouse_id INT UNSIGNED DEFAULT NULL;
    SET p_error = NULL;
    SET v_warehouse_id = NULLIF(p_warehouse_id, 0);

    IF v_warehouse_id IS NULL THEN
        SELECT MIN(id)
        INTO v_warehouse_id
        FROM warehouses
        WHERE company_id = p_company_id AND status = 'Active';
    END IF;

    IF p_id = 0 THEN
        IF p_dispatch_number IS NULL OR p_dispatch_number = '' THEN
            SET p_dispatch_number = CONCAT('DSP-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(COALESCE((SELECT MAX(id) FROM dispatch_headers), 0) + 1, 4, '0'));
        ELSEIF EXISTS(SELECT 1 FROM dispatch_headers WHERE company_id = p_company_id AND dispatch_number = p_dispatch_number AND is_deleted = 0) THEN
            SET p_error = 'Dispatch number already exists.';
        END IF;

        IF p_error IS NULL THEN
            INSERT INTO dispatch_headers (
                company_id, dispatch_number, order_id, warehouse_id, dispatch_date,
                courier_name, tracking_number, remarks, status, created_by, updated_by
            ) VALUES (
                p_company_id, p_dispatch_number, p_order_id, v_warehouse_id, COALESCE(p_dispatch_date, NOW()),
                p_courier_name, p_tracking_number, p_remarks, COALESCE(p_status, 'Dispatched'),
                p_user_id, p_user_id
            );
            SET p_new_id = LAST_INSERT_ID();
        END IF;
    ELSE
        UPDATE dispatch_headers
        SET warehouse_id = COALESCE(v_warehouse_id, warehouse_id),
            dispatch_date = COALESCE(p_dispatch_date, dispatch_date),
            courier_name = p_courier_name,
            tracking_number = p_tracking_number,
            remarks = p_remarks,
            status = COALESCE(p_status, status),
            updated_by = p_user_id
        WHERE id = p_id AND company_id = p_company_id;

        SET p_new_id = p_id;
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_Item_Save;
$$
CREATE PROCEDURE sp_Commerce_Dispatch_Item_Save(
    IN p_dispatch_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_quantity_dispatched INT
)
BEGIN
    DECLARE v_company_id INT UNSIGNED;
    DECLARE v_order_id INT UNSIGNED;
    DECLARE v_warehouse_id INT UNSIGNED;
    DECLARE v_dispatch_number VARCHAR(50);
    DECLARE v_user_id INT UNSIGNED;

    SELECT company_id, order_id, warehouse_id, dispatch_number, created_by
    INTO v_company_id, v_order_id, v_warehouse_id, v_dispatch_number, v_user_id
    FROM dispatch_headers
    WHERE id = p_dispatch_id;

    INSERT INTO dispatch_items (
        dispatch_id, product_id, variant_id, quantity_dispatched
    ) VALUES (
        p_dispatch_id, p_product_id, NULLIF(p_variant_id, 0), p_quantity_dispatched
    );

    CALL sp_Stock_DispatchItem(
        v_company_id, v_order_id, v_dispatch_number, v_warehouse_id,
        p_product_id, NULLIF(p_variant_id, 0), p_quantity_dispatched, v_user_id
    );
END;
$$

DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_GetById;
$$
CREATE PROCEDURE sp_Commerce_Dispatch_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT dh.*, o.order_number, o.order_type, o.order_date,
           c.customer_name, d.dealer_name, w.warehouse_name
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    LEFT JOIN warehouses w ON w.id = dh.warehouse_id
    WHERE dh.id = p_id AND dh.company_id = p_company_id AND dh.is_deleted = 0;

    SELECT di.*, p.product_name, p.sku, CONCAT(pv.attribute_name, ' - ', pv.attribute_value) AS variant_name
    FROM dispatch_items di
    JOIN products p ON di.product_id = p.id
    LEFT JOIN product_variants pv ON di.variant_id = pv.id
    WHERE di.dispatch_id = p_id;
END;
$$

DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_GetAll;
$$
CREATE PROCEDURE sp_Commerce_Dispatch_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_order_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET p_page = GREATEST(COALESCE(p_page, 1), 1);
    SET p_page_size = GREATEST(COALESCE(p_page_size, 20), 1);
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    LEFT JOIN warehouses w ON w.id = dh.warehouse_id
    WHERE dh.company_id = p_company_id AND dh.is_deleted = 0
      AND (COALESCE(p_status, '') = '' OR dh.status = p_status)
      AND (COALESCE(p_order_id, 0) = 0 OR dh.order_id = p_order_id)
      AND (COALESCE(p_search, '') = ''
           OR dh.dispatch_number LIKE CONCAT('%', p_search, '%')
           OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%')
           OR w.warehouse_name LIKE CONCAT('%', p_search, '%'));

    SELECT dh.*, o.order_number, o.order_type, c.customer_name, d.dealer_name, w.warehouse_name
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    LEFT JOIN warehouses w ON w.id = dh.warehouse_id
    WHERE dh.company_id = p_company_id AND dh.is_deleted = 0
      AND (COALESCE(p_status, '') = '' OR dh.status = p_status)
      AND (COALESCE(p_order_id, 0) = 0 OR dh.order_id = p_order_id)
      AND (COALESCE(p_search, '') = ''
           OR dh.dispatch_number LIKE CONCAT('%', p_search, '%')
           OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%')
           OR w.warehouse_name LIKE CONCAT('%', p_search, '%'))
    ORDER BY dh.dispatch_date DESC, dh.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;
$$

DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_Delete;
$$
CREATE PROCEDURE sp_Commerce_Dispatch_Delete(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_management TINYINT(1) DEFAULT 1;
    DECLARE v_dispatch_number VARCHAR(50);
    DECLARE v_warehouse_id INT UNSIGNED;
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_product_id INT UNSIGNED;
    DECLARE v_variant_id INT UNSIGNED;
    DECLARE v_qty INT;

    DECLARE cur CURSOR FOR
        SELECT product_id, variant_id, quantity_dispatched
        FROM dispatch_items
        WHERE dispatch_id = p_id;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    SET p_error = NULL;

    SELECT dispatch_number, warehouse_id
    INTO v_dispatch_number, v_warehouse_id
    FROM dispatch_headers
    WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0
    LIMIT 1;

    IF v_dispatch_number IS NULL THEN
        SET p_error = 'Dispatch not found or already deleted.';
    ELSE
        SELECT COALESCE(i.inv_management, c.inv_management, 1)
        INTO v_management
        FROM companies co
        LEFT JOIN inventory_settings i ON i.company_id = co.id
        LEFT JOIN commerce_config c ON c.company_id = co.id
        WHERE co.id = p_company_id
        LIMIT 1;

        IF COALESCE(v_management, 1) = 1 THEN
            OPEN cur;
            read_loop: LOOP
                FETCH cur INTO v_product_id, v_variant_id, v_qty;
                IF v_done = 1 THEN
                    LEAVE read_loop;
                END IF;

                CALL sp_Stock_AddLedgerAndUpdate(
                    p_company_id, v_warehouse_id, v_product_id, v_variant_id,
                    'Dispatch Reversal', v_dispatch_number, v_qty, 0, 0,
                    'Stock restored after dispatch cancellation', p_user_id
                );
            END LOOP;
            CLOSE cur;
        END IF;

        UPDATE dispatch_headers
        SET is_deleted = 1, status = 'Cancelled', updated_by = p_user_id
        WHERE id = p_id AND company_id = p_company_id;
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_StockAdjustment_Save;
$$
CREATE PROCEDURE sp_StockAdjustment_Save(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_physical_qty DECIMAL(18,4),
    IN p_reason VARCHAR(100),
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_adjustment_number VARCHAR(50)
)
BEGIN
    DECLARE v_system_qty DECIMAL(18,4) DEFAULT 0;
    DECLARE v_adjustment_qty DECIMAL(18,4) DEFAULT 0;

    SELECT COALESCE(available_qty, 0)
    INTO v_system_qty
    FROM warehouse_stock
    WHERE company_id = p_company_id
      AND warehouse_id = p_warehouse_id
      AND product_id = p_product_id
      AND (variant_id = p_variant_id OR (variant_id IS NULL AND p_variant_id IS NULL))
    LIMIT 1;

    SET v_adjustment_qty = COALESCE(p_physical_qty, 0) - COALESCE(v_system_qty, 0);
    SET p_adjustment_number = CONCAT('ADJ-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));

    INSERT INTO stock_adjustments (
        company_id, adjustment_number, warehouse_id, product_id, variant_id,
        system_qty, physical_qty, adjustment_qty, reason, remarks, created_by
    ) VALUES (
        p_company_id, p_adjustment_number, p_warehouse_id, p_product_id, NULLIF(p_variant_id, 0),
        v_system_qty, COALESCE(p_physical_qty, 0), v_adjustment_qty, p_reason, p_remarks, p_user_id
    );

    IF v_adjustment_qty > 0 THEN
        CALL sp_Stock_AddLedgerAndUpdate(
            p_company_id, p_warehouse_id, p_product_id, NULLIF(p_variant_id, 0),
            'Adjustment', p_adjustment_number, v_adjustment_qty, 0, 0, p_remarks, p_user_id
        );
    ELSEIF v_adjustment_qty < 0 THEN
        CALL sp_Stock_AddLedgerAndUpdate(
            p_company_id, p_warehouse_id, p_product_id, NULLIF(p_variant_id, 0),
            'Adjustment', p_adjustment_number, 0, ABS(v_adjustment_qty), 0, p_remarks, p_user_id
        );
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_StockTransfer_Create;
$$
CREATE PROCEDURE sp_StockTransfer_Create(
    IN p_company_id INT UNSIGNED,
    IN p_from_warehouse_id INT UNSIGNED,
    IN p_to_warehouse_id INT UNSIGNED,
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_transfer_id INT UNSIGNED,
    OUT p_transfer_number VARCHAR(50)
)
BEGIN
    IF p_from_warehouse_id = p_to_warehouse_id THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'From and to warehouses must be different.';
    END IF;

    SET p_transfer_number = CONCAT('TRF-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));

    INSERT INTO stock_transfer_headers (
        company_id, transfer_number, from_warehouse_id, to_warehouse_id,
        status, remarks, created_by
    ) VALUES (
        p_company_id, p_transfer_number, p_from_warehouse_id, p_to_warehouse_id,
        'Completed', p_remarks, p_user_id
    );

    SET p_transfer_id = LAST_INSERT_ID();
END;
$$

DROP PROCEDURE IF EXISTS sp_StockTransferItem_Save;
$$
CREATE PROCEDURE sp_StockTransferItem_Save(
    IN p_company_id INT UNSIGNED,
    IN p_transfer_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_quantity DECIMAL(18,4),
    IN p_user_id INT UNSIGNED
)
BEGIN
    DECLARE v_from_wh INT UNSIGNED;
    DECLARE v_to_wh INT UNSIGNED;
    DECLARE v_transfer_no VARCHAR(50);

    SELECT from_warehouse_id, to_warehouse_id, transfer_number
    INTO v_from_wh, v_to_wh, v_transfer_no
    FROM stock_transfer_headers
    WHERE id = p_transfer_id AND company_id = p_company_id;

    INSERT INTO stock_transfer_items (
        transfer_id, product_id, variant_id, quantity
    ) VALUES (
        p_transfer_id, p_product_id, NULLIF(p_variant_id, 0), p_quantity
    );

    CALL sp_Stock_AddLedgerAndUpdate(
        p_company_id, v_from_wh, p_product_id, NULLIF(p_variant_id, 0),
        'Transfer Out', v_transfer_no, 0, p_quantity, 0, 'Transfer out', p_user_id
    );

    CALL sp_Stock_AddLedgerAndUpdate(
        p_company_id, v_to_wh, p_product_id, NULLIF(p_variant_id, 0),
        'Transfer In', v_transfer_no, p_quantity, 0, 0, 'Transfer in', p_user_id
    );
END;
$$

DROP PROCEDURE IF EXISTS sp_Commerce_Return_UpdateStatus;
$$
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
    DECLARE v_return_number VARCHAR(50);
    DECLARE v_warehouse_id INT UNSIGNED;
    DECLARE v_management TINYINT(1) DEFAULT 1;
    DECLARE v_done INT DEFAULT 0;
    DECLARE v_product_id INT UNSIGNED;
    DECLARE v_variant_id INT UNSIGNED;
    DECLARE v_qty INT;
    DECLARE v_condition VARCHAR(50);
    DECLARE v_balance DECIMAL(18,4) DEFAULT 0;

    DECLARE cur CURSOR FOR
        SELECT product_id, variant_id, quantity_returned, `condition`
        FROM return_items
        WHERE return_id = p_id;
    DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

    SELECT status, order_id, return_number, warehouse_id
    INTO v_old_status, v_order_id, v_return_number, v_warehouse_id
    FROM returns
    WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;

    IF v_old_status IS NULL THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Return not found or unauthorized.';
    END IF;

    IF v_warehouse_id IS NULL THEN
        SELECT dh.warehouse_id
        INTO v_warehouse_id
        FROM dispatch_headers dh
        WHERE dh.company_id = p_company_id
          AND dh.order_id = v_order_id
          AND dh.is_deleted = 0
          AND dh.warehouse_id IS NOT NULL
        ORDER BY dh.dispatch_date DESC, dh.id DESC
        LIMIT 1;
    END IF;

    IF v_warehouse_id IS NULL THEN
        SELECT MIN(id)
        INTO v_warehouse_id
        FROM warehouses
        WHERE company_id = p_company_id AND status = 'Active';
    END IF;

    UPDATE returns
    SET status = p_status,
        warehouse_id = COALESCE(v_warehouse_id, warehouse_id),
        remarks = CONCAT(COALESCE(remarks, ''), '\n', p_status, ' Remarks: ', COALESCE(p_remarks, '')),
        updated_by = p_user_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND company_id = p_company_id;

    IF p_status IN ('Approved', 'Completed') AND v_old_status NOT IN ('Approved', 'Completed') THEN
        SELECT COALESCE(i.inv_management, c.inv_management, 1)
        INTO v_management
        FROM companies co
        LEFT JOIN inventory_settings i ON i.company_id = co.id
        LEFT JOIN commerce_config c ON c.company_id = co.id
        WHERE co.id = p_company_id
        LIMIT 1;

        IF COALESCE(v_management, 1) = 1 THEN
            IF v_warehouse_id IS NULL THEN
                SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active warehouse is required to restock return.';
            END IF;

            OPEN cur;
            read_loop: LOOP
                FETCH cur INTO v_product_id, v_variant_id, v_qty, v_condition;
                IF v_done = 1 THEN
                    LEAVE read_loop;
                END IF;

                IF COALESCE(v_condition, 'Intact') IN ('Intact', 'Opened', 'Good', 'Sellable') THEN
                    CALL sp_Stock_AddLedgerAndUpdate(
                        p_company_id, v_warehouse_id, v_product_id, v_variant_id,
                        'Return', v_return_number, v_qty, 0, 0,
                        CONCAT('Return restocked. Condition: ', COALESCE(v_condition, 'Intact')),
                        p_user_id
                    );
                ELSE
                    UPDATE warehouse_stock
                    SET defective_qty = defective_qty + v_qty
                    WHERE company_id = p_company_id
                      AND warehouse_id = v_warehouse_id
                      AND product_id = v_product_id
                      AND (variant_id = v_variant_id OR (variant_id IS NULL AND v_variant_id IS NULL));

                    IF ROW_COUNT() = 0 THEN
                        INSERT INTO warehouse_stock (
                            company_id, warehouse_id, product_id, variant_id, available_qty, defective_qty
                        ) VALUES (
                            p_company_id, v_warehouse_id, v_product_id, v_variant_id, 0, v_qty
                        );
                    END IF;

                    SELECT COALESCE(available_qty, 0)
                    INTO v_balance
                    FROM warehouse_stock
                    WHERE company_id = p_company_id
                      AND warehouse_id = v_warehouse_id
                      AND product_id = v_product_id
                      AND (variant_id = v_variant_id OR (variant_id IS NULL AND v_variant_id IS NULL))
                    LIMIT 1;

                    INSERT INTO stock_ledger (
                        company_id, warehouse_id, product_id, variant_id, transaction_type,
                        reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_by
                    ) VALUES (
                        p_company_id, v_warehouse_id, v_product_id, v_variant_id, 'Return',
                        v_return_number, 0, 0, v_balance, 0,
                        CONCAT('Defective/non-saleable return quantity ', v_qty, '. Condition: ', COALESCE(v_condition, 'Unknown')),
                        p_user_id
                    );
                END IF;
            END LOOP;
            CLOSE cur;
        END IF;
    END IF;
END;
$$

DROP PROCEDURE IF EXISTS sp_Inventory_GetDashboardStats;
$$
CREATE PROCEDURE sp_Inventory_GetDashboardStats(
    IN p_company_id INT UNSIGNED
)
BEGIN
    SELECT
        (SELECT COUNT(*) FROM products WHERE company_id = p_company_id) AS total_products,
        COALESCE(SUM(CASE WHEN COALESCE(s.total_qty, 0) > 0 THEN 1 ELSE 0 END), 0) AS in_stock_products,
        COALESCE(SUM(CASE WHEN COALESCE(s.total_qty, 0) <= 0 THEN 1 ELSE 0 END), 0) AS out_of_stock_products,
        COALESCE(SUM(CASE
            WHEN COALESCE(s.total_qty, 0) > 0
             AND COALESCE(s.total_qty, 0) <= CASE WHEN COALESCE(p.low_stock_threshold, 0) > 0 THEN p.low_stock_threshold ELSE 10 END
            THEN 1 ELSE 0 END), 0) AS low_stock_products,
        COALESCE(SUM(COALESCE(s.stock_value, 0)), 0) AS inventory_value
    FROM products p
    LEFT JOIN (
        SELECT product_id,
               SUM(available_qty) AS total_qty,
               SUM(available_qty * COALESCE(last_opening_rate, 0)) AS stock_value
        FROM warehouse_stock
        WHERE company_id = p_company_id
        GROUP BY product_id
    ) s ON s.product_id = p.id
    WHERE p.company_id = p_company_id;

    SELECT w.warehouse_name AS label, CAST(COALESCE(SUM(ws.available_qty), 0) AS SIGNED) AS value
    FROM warehouses w
    LEFT JOIN warehouse_stock ws ON ws.warehouse_id = w.id AND ws.company_id = w.company_id
    WHERE w.company_id = p_company_id
    GROUP BY w.id, w.warehouse_name
    ORDER BY w.warehouse_name;
END;
$$

DROP PROCEDURE IF EXISTS sp_StockLedger_GetAll;
$$
CREATE PROCEDURE sp_StockLedger_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_from_date DATE,
    IN p_to_date DATE,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET p_page = GREATEST(COALESCE(p_page, 1), 1);
    SET p_page_size = GREATEST(COALESCE(p_page_size, 50), 1);
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM stock_ledger
    WHERE company_id = p_company_id
      AND (COALESCE(p_warehouse_id, 0) = 0 OR warehouse_id = p_warehouse_id)
      AND (COALESCE(p_product_id, 0) = 0 OR product_id = p_product_id)
      AND (p_from_date IS NULL OR DATE(transaction_date) >= p_from_date)
      AND (p_to_date IS NULL OR DATE(transaction_date) <= p_to_date);

    SELECT sl.*, w.warehouse_name, p.product_name, p.sku
    FROM stock_ledger sl
    JOIN warehouses w ON sl.warehouse_id = w.id
    JOIN products p ON sl.product_id = p.id
    WHERE sl.company_id = p_company_id
      AND (COALESCE(p_warehouse_id, 0) = 0 OR sl.warehouse_id = p_warehouse_id)
      AND (COALESCE(p_product_id, 0) = 0 OR sl.product_id = p_product_id)
      AND (p_from_date IS NULL OR DATE(sl.transaction_date) >= p_from_date)
      AND (p_to_date IS NULL OR DATE(sl.transaction_date) <= p_to_date)
    ORDER BY sl.transaction_date DESC, sl.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;
$$

DROP PROCEDURE IF EXISTS sp_stock_summary_report;
$$
CREATE PROCEDURE sp_stock_summary_report(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT p.id AS product_id,
           p.product_name,
           p.sku,
           COALESCE(SUM(ws.available_qty), 0) AS current_qty,
           COALESCE(SUM(ws.reserved_qty), 0) AS reserved_qty,
           COALESCE(SUM(ws.available_qty - ws.reserved_qty), 0) AS available_qty,
           CASE WHEN COALESCE(p.low_stock_threshold, 0) > 0 THEN p.low_stock_threshold ELSE 10 END AS low_stock_threshold,
           COALESCE(SUM(ws.available_qty * COALESCE(ws.last_opening_rate, 0)), 0) AS stock_value
    FROM products p
    LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.company_id = p.company_id
    WHERE p.company_id = p_company_id
    GROUP BY p.id, p.product_name, p.sku, p.low_stock_threshold
    ORDER BY p.product_name;
END;
$$

DROP PROCEDURE IF EXISTS sp_stock_movement_report;
$$
CREATE PROCEDURE sp_stock_movement_report(
    IN p_company_id INT UNSIGNED,
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT DATE(transaction_date) AS movement_date,
           transaction_type,
           SUM(in_qty) AS in_qty,
           SUM(out_qty) AS out_qty,
           COUNT(*) AS movement_count
    FROM stock_ledger
    WHERE company_id = p_company_id
      AND (p_from_date IS NULL OR DATE(transaction_date) >= p_from_date)
      AND (p_to_date IS NULL OR DATE(transaction_date) <= p_to_date)
    GROUP BY DATE(transaction_date), transaction_type
    ORDER BY movement_date DESC, transaction_type;
END;
$$

DROP PROCEDURE IF EXISTS sp_low_stock_report;
$$
CREATE PROCEDURE sp_low_stock_report(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT *
    FROM (
        SELECT p.id AS product_id,
               p.product_name,
               p.sku,
               COALESCE(SUM(ws.available_qty - ws.reserved_qty), 0) AS available_qty,
               CASE WHEN COALESCE(p.low_stock_threshold, 0) > 0 THEN p.low_stock_threshold ELSE 10 END AS low_stock_threshold
        FROM products p
        LEFT JOIN warehouse_stock ws ON ws.product_id = p.id AND ws.company_id = p.company_id
        WHERE p.company_id = p_company_id
        GROUP BY p.id, p.product_name, p.sku, p.low_stock_threshold
    ) x
    WHERE x.available_qty <= x.low_stock_threshold
    ORDER BY x.available_qty ASC, x.product_name;
END;
$$

DROP PROCEDURE IF EXISTS sp_inventory_valuation_report;
$$
CREATE PROCEDURE sp_inventory_valuation_report(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT p.id AS product_id,
           p.product_name,
           p.sku,
           w.id AS warehouse_id,
           w.warehouse_name,
           COALESCE(ws.available_qty, 0) AS current_qty,
           COALESCE(ws.last_opening_rate, 0) AS rate,
           COALESCE(ws.available_qty * COALESCE(ws.last_opening_rate, 0), 0) AS stock_value
    FROM warehouse_stock ws
    JOIN products p ON p.id = ws.product_id
    JOIN warehouses w ON w.id = ws.warehouse_id
    WHERE ws.company_id = p_company_id
    ORDER BY p.product_name, w.warehouse_name;
END;
$$

DROP PROCEDURE IF EXISTS sp_warehouse_stock_report;
$$
CREATE PROCEDURE sp_warehouse_stock_report(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED
)
BEGIN
    SELECT w.id AS warehouse_id,
           w.warehouse_name,
           p.id AS product_id,
           p.product_name,
           p.sku,
           ws.variant_id,
           COALESCE(ws.available_qty, 0) AS current_qty,
           COALESCE(ws.reserved_qty, 0) AS reserved_qty,
           COALESCE(ws.available_qty - ws.reserved_qty, 0) AS available_qty,
           COALESCE(ws.defective_qty, 0) AS defective_qty
    FROM warehouse_stock ws
    JOIN warehouses w ON w.id = ws.warehouse_id
    JOIN products p ON p.id = ws.product_id
    WHERE ws.company_id = p_company_id
      AND (COALESCE(p_warehouse_id, 0) = 0 OR ws.warehouse_id = p_warehouse_id)
    ORDER BY w.warehouse_name, p.product_name;
END;
$$

DROP PROCEDURE IF EXISTS sp_serial_number_save;
$$
CREATE PROCEDURE sp_serial_number_save(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_batch_id INT UNSIGNED,
    IN p_serial_number VARCHAR(150),
    IN p_status VARCHAR(50)
)
BEGIN
    INSERT INTO serial_numbers (
        company_id, warehouse_id, product_id, variant_id, batch_id, serial_number, status
    ) VALUES (
        p_company_id, p_warehouse_id, p_product_id, NULLIF(p_variant_id, 0),
        NULLIF(p_batch_id, 0), p_serial_number, COALESCE(NULLIF(p_status, ''), 'Available')
    )
    ON DUPLICATE KEY UPDATE
        warehouse_id = VALUES(warehouse_id),
        product_id = VALUES(product_id),
        variant_id = VALUES(variant_id),
        batch_id = VALUES(batch_id),
        status = VALUES(status);
END;
$$

DROP PROCEDURE IF EXISTS sp_serial_number_report;
$$
CREATE PROCEDURE sp_serial_number_report(
    IN p_company_id INT UNSIGNED,
    IN p_status VARCHAR(50)
)
BEGIN
    SELECT sn.*, w.warehouse_name, p.product_name, p.sku, b.batch_number
    FROM serial_numbers sn
    JOIN warehouses w ON w.id = sn.warehouse_id
    JOIN products p ON p.id = sn.product_id
    LEFT JOIN batch_master b ON b.id = sn.batch_id
    WHERE sn.company_id = p_company_id
      AND (COALESCE(p_status, '') = '' OR sn.status = p_status)
    ORDER BY sn.created_at DESC, sn.id DESC;
END;
$$

DROP PROCEDURE IF EXISTS sp_batch_save;
$$
CREATE PROCEDURE sp_batch_save(
    IN p_company_id INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_batch_number VARCHAR(100),
    IN p_mfg_date DATE,
    IN p_exp_date DATE,
    IN p_quantity DECIMAL(18,4)
)
BEGIN
    INSERT INTO batch_master (
        company_id, warehouse_id, product_id, variant_id, batch_number,
        mfg_date, exp_date, initial_qty, available_qty
    ) VALUES (
        p_company_id, NULLIF(p_warehouse_id, 0), p_product_id, NULLIF(p_variant_id, 0),
        p_batch_number, p_mfg_date, p_exp_date, COALESCE(p_quantity, 0), COALESCE(p_quantity, 0)
    )
    ON DUPLICATE KEY UPDATE
        warehouse_id = VALUES(warehouse_id),
        mfg_date = VALUES(mfg_date),
        exp_date = VALUES(exp_date),
        available_qty = VALUES(available_qty);
END;
$$

DROP PROCEDURE IF EXISTS sp_batch_report;
$$
CREATE PROCEDURE sp_batch_report(
    IN p_company_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED
)
BEGIN
    SELECT b.*, p.product_name, p.sku
    FROM batch_master b
    JOIN products p ON p.id = b.product_id
    WHERE b.company_id = p_company_id
      AND (COALESCE(p_product_id, 0) = 0 OR b.product_id = p_product_id)
    ORDER BY b.exp_date IS NULL, b.exp_date ASC, b.created_at DESC;
END;
$$

