-- =====================================================================================
-- Phase 5: Orders & Dispatch Management Stored Procedures
-- =====================================================================================

-- ── 1. ORDER SAVE (CREATE / UPDATE) ──────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Order_Save;
CREATE PROCEDURE sp_Commerce_Order_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    INOUT p_order_number VARCHAR(50),
    IN p_order_date DATETIME,
    IN p_order_source VARCHAR(50),
    IN p_order_type VARCHAR(50),
    IN p_customer_id INT UNSIGNED,
    IN p_dealer_id INT UNSIGNED,
    IN p_sales_executive_id INT UNSIGNED,
    IN p_payment_mode VARCHAR(50),
    IN p_order_status VARCHAR(50),
    IN p_remarks TEXT,
    IN p_total_qty INT,
    IN p_total_amount DECIMAL(18,2),
    IN p_discount_amount DECIMAL(18,2),
    IN p_tax_amount DECIMAL(18,2),
    IN p_shipping_charge DECIMAL(18,2),
    IN p_net_amount DECIMAL(18,2),
    IN p_created_by_employee INT UNSIGNED,
    IN p_created_on_behalf_of VARCHAR(50),
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_old_status VARCHAR(50) DEFAULT NULL;
    SET p_error = NULL;

    IF p_id = 0 THEN
        IF p_order_number IS NULL OR p_order_number = '' THEN
            SET p_order_number = CONCAT('ORD-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(COALESCE((SELECT MAX(id) FROM orders), 0) + 1, 4, '0'));
        ELSE
            IF EXISTS(SELECT 1 FROM orders WHERE company_id = p_company_id AND order_number = p_order_number AND is_deleted = 0) THEN
                SET p_error = 'Order number already exists.';
            END IF;
        END IF;

        IF p_error IS NULL THEN
            INSERT INTO orders (
                company_id, order_number, order_date, order_source, order_type,
                customer_id, dealer_id, sales_executive_id, payment_mode, order_status,
                remarks, total_qty, total_amount, discount_amount, tax_amount,
                shipping_charge, net_amount, created_by_employee, created_on_behalf_of,
                created_by, updated_by
            ) VALUES (
                p_company_id, p_order_number, COALESCE(p_order_date, NOW()), p_order_source, p_order_type,
                p_customer_id, p_dealer_id, p_sales_executive_id, p_payment_mode, COALESCE(p_order_status, 'Draft'),
                p_remarks, p_total_qty, p_total_amount, p_discount_amount, p_tax_amount,
                p_shipping_charge, p_net_amount, p_created_by_employee, p_created_on_behalf_of,
                p_user_id, p_user_id
            );
            SET p_new_id = LAST_INSERT_ID();

            INSERT INTO order_status_history (
                order_id, old_status, new_status, changed_by, remarks
            ) VALUES (
                p_new_id, NULL, COALESCE(p_order_status, 'Draft'), p_user_id, 'Order Created'
            );
        END IF;
    ELSE
        SELECT order_status INTO v_old_status FROM orders WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;

        IF v_old_status IS NULL THEN
            SET p_error = 'Order not found.';
        ELSE
            UPDATE orders SET
                order_date = COALESCE(p_order_date, order_date),
                order_source = p_order_source,
                order_type = p_order_type,
                customer_id = p_customer_id,
                dealer_id = p_dealer_id,
                sales_executive_id = p_sales_executive_id,
                payment_mode = p_payment_mode,
                order_status = COALESCE(p_order_status, order_status),
                remarks = p_remarks,
                total_qty = p_total_qty,
                total_amount = p_total_amount,
                discount_amount = p_discount_amount,
                tax_amount = p_tax_amount,
                shipping_charge = p_shipping_charge,
                net_amount = p_net_amount,
                updated_by = p_user_id
            WHERE id = p_id AND company_id = p_company_id;

            SET p_new_id = p_id;

            IF p_order_status IS NOT NULL AND v_old_status <> p_order_status THEN
                INSERT INTO order_status_history (
                    order_id, old_status, new_status, changed_by, remarks
                ) VALUES (
                    p_id, v_old_status, p_order_status, p_user_id, 'Order Updated'
                );
            END IF;
        END IF;
    END IF;
END;

-- ── 2. ORDER ITEM SAVE & CLEAR ──────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Order_Items_Clear;
CREATE PROCEDURE sp_Commerce_Order_Items_Clear(
    IN p_order_id INT UNSIGNED
)
BEGIN
    DELETE FROM order_items WHERE order_id = p_order_id;
END;

DROP PROCEDURE IF EXISTS sp_Commerce_Order_Item_Save;
CREATE PROCEDURE sp_Commerce_Order_Item_Save(
    IN p_order_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_quantity INT,
    IN p_rate DECIMAL(18,2),
    IN p_discount DECIMAL(18,2),
    IN p_tax DECIMAL(18,2),
    IN p_amount DECIMAL(18,2),
    IN p_net_amount DECIMAL(18,2)
)
BEGIN
    INSERT INTO order_items (
        order_id, product_id, variant_id, quantity, rate, discount, tax, amount, net_amount
    ) VALUES (
        p_order_id, p_product_id, p_variant_id, p_quantity, p_rate, p_discount, p_tax, p_amount, p_net_amount
    );
END;

-- ── 3. ORDER ADDRESS SAVE ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Order_Address_Save;
CREATE PROCEDURE sp_Commerce_Order_Address_Save(
    IN p_order_id INT UNSIGNED,
    IN p_address_type VARCHAR(50),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_address_line1 VARCHAR(255),
    IN p_address_line2 VARCHAR(255),
    IN p_landmark VARCHAR(255),
    IN p_city VARCHAR(100),
    IN p_state VARCHAR(100),
    IN p_country VARCHAR(100),
    IN p_pincode VARCHAR(20)
)
BEGIN
    DELETE FROM order_addresses WHERE order_id = p_order_id AND address_type = p_address_type;
    
    INSERT INTO order_addresses (
        order_id, address_type, contact_person, mobile, address_line1, address_line2,
        landmark, city, state, country, pincode
    ) VALUES (
        p_order_id, p_address_type, p_contact_person, p_mobile, p_address_line1, p_address_line2,
        p_landmark, p_city, p_state, COALESCE(NULLIF(p_country, ''), 'India'), p_pincode
    );
END;

-- ── 4. ORDER GET BY ID ───────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Order_GetById;
CREATE PROCEDURE sp_Commerce_Order_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    -- Result Set 1: Order Header
    SELECT o.*,
           c.customer_name, c.customer_code, c.mobile AS customer_mobile, c.email AS customer_email,
           d.dealer_name, d.dealer_code, d.mobile AS dealer_mobile, d.email AS dealer_email,
           CONCAT(e.first_name, ' ', e.last_name) AS sales_executive_name
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    LEFT JOIN company_users e ON o.sales_executive_id = e.id
    WHERE o.id = p_id AND o.company_id = p_company_id AND o.is_deleted = 0;

    -- Result Set 2: Order Items
    SELECT oi.*, p.product_name, p.sku, CONCAT(pv.attribute_name, ' - ', pv.attribute_value) AS variant_name
    FROM order_items oi
    JOIN products p ON oi.product_id = p.id
    LEFT JOIN product_variants pv ON oi.variant_id = pv.id
    WHERE oi.order_id = p_id;

    -- Result Set 3: Order Addresses
    SELECT * FROM order_addresses WHERE order_id = p_id;

    -- Result Set 4: Order Status History
    SELECT osh.*, CONCAT(u.first_name, ' ', u.last_name) AS changed_by_name
    FROM order_status_history osh
    LEFT JOIN company_users u ON osh.changed_by = u.id
    WHERE osh.order_id = p_id
    ORDER BY osh.changed_at DESC;

    -- Result Set 5: Order Dispatches
    SELECT dh.*, CONCAT(u.first_name, ' ', u.last_name) AS created_by_name
    FROM dispatch_headers dh
    LEFT JOIN company_users u ON dh.created_by = u.id
    WHERE dh.order_id = p_id AND dh.is_deleted = 0
    ORDER BY dh.dispatch_date DESC;

    -- Result Set 6: Dispatch Items
    SELECT di.*, p.product_name, p.sku, CONCAT(pv.attribute_name, ' - ', pv.attribute_value) AS variant_name
    FROM dispatch_items di
    JOIN dispatch_headers dh ON di.dispatch_id = dh.id
    JOIN products p ON di.product_id = p.id
    LEFT JOIN product_variants pv ON di.variant_id = pv.id
    WHERE dh.order_id = p_id AND dh.is_deleted = 0;
END;

-- ── 5. ORDER GET ALL (LIST) ──────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Order_GetAll;
CREATE PROCEDURE sp_Commerce_Order_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_order_type VARCHAR(50),
    IN p_customer_id INT UNSIGNED,
    IN p_dealer_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_status IS NULL THEN SET p_status = ''; END IF;
    IF p_order_type IS NULL THEN SET p_order_type = ''; END IF;

    -- Count total records
    SELECT COUNT(*) AS total_count
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE o.company_id = p_company_id AND o.is_deleted = 0
      AND (p_status = '' OR o.order_status = p_status)
      AND (p_order_type = '' OR o.order_type = p_order_type)
      AND (p_customer_id IS NULL OR p_customer_id = 0 OR o.customer_id = p_customer_id)
      AND (p_dealer_id IS NULL OR p_dealer_id = 0 OR o.dealer_id = p_dealer_id)
      AND (p_search = '' OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%'));

    -- Paginated records
    SELECT o.*,
           c.customer_name, c.customer_code,
           d.dealer_name, d.dealer_code
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE o.company_id = p_company_id AND o.is_deleted = 0
      AND (p_status = '' OR o.order_status = p_status)
      AND (p_order_type = '' OR o.order_type = p_order_type)
      AND (p_customer_id IS NULL OR p_customer_id = 0 OR o.customer_id = p_customer_id)
      AND (p_dealer_id IS NULL OR p_dealer_id = 0 OR o.dealer_id = p_dealer_id)
      AND (p_search = '' OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%'))
    ORDER BY o.order_date DESC, o.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;

-- ── 6. ORDER UPDATE STATUS ───────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Order_UpdateStatus;
CREATE PROCEDURE sp_Commerce_Order_UpdateStatus(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_old_status VARCHAR(50) DEFAULT NULL;
    SET p_error = NULL;

    SELECT order_status INTO v_old_status
    FROM orders
    WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;

    IF v_old_status IS NULL THEN
        SET p_error = 'Order not found.';
    ELSE
        UPDATE orders SET order_status = p_status, updated_by = p_user_id
        WHERE id = p_id AND company_id = p_company_id;

        INSERT INTO order_status_history (
            order_id, old_status, new_status, changed_by, remarks
        ) VALUES (
            p_id, v_old_status, p_status, p_user_id, p_remarks
        );
    END IF;
END;

-- ── 7. DISPATCH SAVE (CREATE / UPDATE) ───────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_Save;
CREATE PROCEDURE sp_Commerce_Dispatch_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    INOUT p_dispatch_number VARCHAR(50),
    IN p_order_id INT UNSIGNED,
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
    SET p_error = NULL;

    IF p_id = 0 THEN
        IF p_dispatch_number IS NULL OR p_dispatch_number = '' THEN
            SET p_dispatch_number = CONCAT('DSP-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(COALESCE((SELECT MAX(id) FROM dispatch_headers), 0) + 1, 4, '0'));
        ELSE
            IF EXISTS(SELECT 1 FROM dispatch_headers WHERE company_id = p_company_id AND dispatch_number = p_dispatch_number AND is_deleted = 0) THEN
                SET p_error = 'Dispatch number already exists.';
            END IF;
        END IF;

        IF p_error IS NULL THEN
            INSERT INTO dispatch_headers (
                company_id, dispatch_number, order_id, dispatch_date,
                courier_name, tracking_number, remarks, status,
                created_by, updated_by
            ) VALUES (
                p_company_id, p_dispatch_number, p_order_id, COALESCE(p_dispatch_date, NOW()),
                p_courier_name, p_tracking_number, p_remarks, COALESCE(p_status, 'Dispatched'),
                p_user_id, p_user_id
            );
            SET p_new_id = LAST_INSERT_ID();
        END IF;
    ELSE
        UPDATE dispatch_headers SET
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

-- ── 8. DISPATCH ITEM SAVE ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_Item_Save;
CREATE PROCEDURE sp_Commerce_Dispatch_Item_Save(
    IN p_dispatch_id INT UNSIGNED,
    IN p_product_id INT UNSIGNED,
    IN p_variant_id INT UNSIGNED,
    IN p_quantity_dispatched INT
)
BEGIN
    INSERT INTO dispatch_items (
        dispatch_id, product_id, variant_id, quantity_dispatched
    ) VALUES (
        p_dispatch_id, p_product_id, p_variant_id, p_quantity_dispatched
    );
END;

-- ── 9. DISPATCH GET BY ID ────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_GetById;
CREATE PROCEDURE sp_Commerce_Dispatch_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    -- Result Set 1: Dispatch Header
    SELECT dh.*, o.order_number, o.order_type, o.order_date,
           c.customer_name, d.dealer_name
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE dh.id = p_id AND dh.company_id = p_company_id AND dh.is_deleted = 0;

    -- Result Set 2: Dispatch Items
    SELECT di.*, p.product_name, p.sku, CONCAT(pv.attribute_name, ' - ', pv.attribute_value) AS variant_name
    FROM dispatch_items di
    JOIN products p ON di.product_id = p.id
    LEFT JOIN product_variants pv ON di.variant_id = pv.id
    WHERE di.dispatch_id = p_id;
END;

-- ── 10. DISPATCH DELETE (SOFT DELETE) ──────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_Delete;
CREATE PROCEDURE sp_Commerce_Dispatch_Delete(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;

    -- Soft delete the dispatch header
    UPDATE dispatch_headers
    SET is_deleted = 1, status = 'Cancelled', updated_by = p_user_id
    WHERE id = p_id AND company_id = p_company_id;

    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Dispatch not found or already deleted.';
    END IF;
END;

-- ── 11. DISPATCH GET ALL (LIST) ──────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Dispatch_GetAll;
CREATE PROCEDURE sp_Commerce_Dispatch_GetAll(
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

    -- Count total records
    SELECT COUNT(*) AS total_count
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE dh.company_id = p_company_id AND dh.is_deleted = 0
      AND (p_status = '' OR dh.status = p_status)
      AND (p_order_id IS NULL OR p_order_id = 0 OR dh.order_id = p_order_id)
      AND (p_search = '' OR dh.dispatch_number LIKE CONCAT('%', p_search, '%')
           OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%'));

    -- Paginated records
    SELECT dh.*, o.order_number, o.order_type,
           c.customer_name, d.dealer_name
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE dh.company_id = p_company_id AND dh.is_deleted = 0
      AND (p_status = '' OR dh.status = p_status)
      AND (p_order_id IS NULL OR p_order_id = 0 OR dh.order_id = p_order_id)
      AND (p_search = '' OR dh.dispatch_number LIKE CONCAT('%', p_search, '%')
           OR o.order_number LIKE CONCAT('%', p_search, '%')
           OR c.customer_name LIKE CONCAT('%', p_search, '%')
           OR d.dealer_name LIKE CONCAT('%', p_search, '%'))
    ORDER BY dh.dispatch_date DESC, dh.id DESC
    LIMIT p_page_size OFFSET v_offset;
END;

-- ── 11. REPORTS ──────────────────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Commerce_Report_Orders;
CREATE PROCEDURE sp_Commerce_Report_Orders(
    IN p_company_id INT UNSIGNED,
    IN p_start_date DATETIME,
    IN p_end_date DATETIME,
    IN p_status VARCHAR(50),
    IN p_order_type VARCHAR(50)
)
BEGIN
    SELECT o.*,
           c.customer_name, c.customer_code,
           d.dealer_name, d.dealer_code
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE o.company_id = p_company_id AND o.is_deleted = 0
      AND (p_start_date IS NULL OR o.order_date >= p_start_date)
      AND (p_end_date IS NULL OR o.order_date <= p_end_date)
      AND (COALESCE(p_status, '') = '' OR o.order_status = p_status)
      AND (COALESCE(p_order_type, '') = '' OR o.order_type = p_order_type)
    ORDER BY o.order_date DESC;
END;

DROP PROCEDURE IF EXISTS sp_Commerce_Report_Dispatches;
CREATE PROCEDURE sp_Commerce_Report_Dispatches(
    IN p_company_id INT UNSIGNED,
    IN p_start_date DATETIME,
    IN p_end_date DATETIME,
    IN p_status VARCHAR(50)
)
BEGIN
    SELECT dh.*, o.order_number, o.order_type,
           c.customer_name, d.dealer_name
    FROM dispatch_headers dh
    JOIN orders o ON dh.order_id = o.id
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE dh.company_id = p_company_id AND dh.is_deleted = 0
      AND (p_start_date IS NULL OR dh.dispatch_date >= p_start_date)
      AND (p_end_date IS NULL OR dh.dispatch_date <= p_end_date)
      AND (COALESCE(p_status, '') = '' OR dh.status = p_status)
    ORDER BY dh.dispatch_date DESC;
END;

DROP PROCEDURE IF EXISTS sp_Commerce_Report_Revenue;
CREATE PROCEDURE sp_Commerce_Report_Revenue(
    IN p_company_id INT UNSIGNED,
    IN p_start_date DATETIME,
    IN p_end_date DATETIME
)
BEGIN
    SELECT DATE(o.order_date) AS date,
           SUM(o.net_amount) AS revenue,
           COUNT(o.id) AS order_count
    FROM orders o
    WHERE o.company_id = p_company_id AND o.is_deleted = 0 AND o.order_status NOT IN ('Cancelled', 'Rejected')
      AND (p_start_date IS NULL OR o.order_date >= p_start_date)
      AND (p_end_date IS NULL OR o.order_date <= p_end_date)
    GROUP BY DATE(o.order_date)
    ORDER BY DATE(o.order_date) ASC;
END;

DROP PROCEDURE IF EXISTS sp_Commerce_Dashboard_KPIs;
CREATE PROCEDURE sp_Commerce_Dashboard_KPIs(
    IN p_company_id INT UNSIGNED
)
BEGIN
    -- Result Set 1: Summary Metrics
    SELECT
        COALESCE(SUM(CASE WHEN order_status NOT IN ('Cancelled', 'Rejected') THEN net_amount ELSE 0 END), 0) AS total_revenue,
        COUNT(id) AS total_orders,
        COUNT(CASE WHEN order_status = 'Pending Approval' THEN 1 END) AS pending_approvals,
        COUNT(CASE WHEN order_status = 'Approved' THEN 1 END) AS approved_orders,
        COUNT(CASE WHEN order_status = 'Processing' THEN 1 END) AS processing_orders
    FROM orders
    WHERE company_id = p_company_id AND is_deleted = 0;

    -- Result Set 2: Recent Orders
    SELECT o.*,
           c.customer_name,
           d.dealer_name
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    LEFT JOIN dealers d ON o.dealer_id = d.id
    WHERE o.company_id = p_company_id AND o.is_deleted = 0
    ORDER BY o.order_date DESC
    LIMIT 5;

    -- Result Set 3: Orders by Status count
    SELECT order_status AS status, COUNT(*) AS count, SUM(net_amount) AS total_amount
    FROM orders
    WHERE company_id = p_company_id AND is_deleted = 0
    GROUP BY order_status;
END;
