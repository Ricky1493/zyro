-- =============================================================================
-- Phase 9: Billing, POS, Double-Entry & GST Stored Procedures
-- Database: admin_zyro
-- =============================================================================

USE admin_zyro;

-- -----------------------------------------------------------------------------
-- 1. Sales Invoice / POS Sale Save
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_SalesInvoice_Save;
DELIMITER $$
CREATE PROCEDURE sp_Bill_SalesInvoice_Save(
    IN p_company_id             INT UNSIGNED,
    IN p_warehouse_id           INT UNSIGNED,
    IN p_customer_id           INT UNSIGNED,
    IN p_customer_name         VARCHAR(200),
    IN p_customer_mobile       VARCHAR(20),
    IN p_customer_gstin        VARCHAR(20),
    IN p_invoice_type          VARCHAR(30),
    IN p_invoice_date          DATE,
    IN p_due_date              DATE,
    IN p_place_of_supply       VARCHAR(100),
    IN p_total_taxable_amount  DECIMAL(14,2),
    IN p_total_cgst            DECIMAL(14,2),
    IN p_total_sgst            DECIMAL(14,2),
    IN p_total_igst            DECIMAL(14,2),
    IN p_total_cess            DECIMAL(14,2),
    IN p_discount_amount       DECIMAL(14,2),
    IN p_round_off             DECIMAL(6,2),
    IN p_grand_total           DECIMAL(14,2),
    IN p_paid_amount           DECIMAL(14,2),
    IN p_payment_method        VARCHAR(30),
    IN p_remarks               TEXT,
    IN p_user_id               INT UNSIGNED,
    IN p_pos_shift_id          INT UNSIGNED,
    IN p_items_json            JSON,
    OUT p_new_id               INT UNSIGNED,
    OUT p_invoice_no           VARCHAR(100),
    OUT p_error                VARCHAR(255)
)
BEGIN
    DECLARE v_doc_type VARCHAR(50);
    DECLARE v_fy_id INT UNSIGNED DEFAULT 0;
    DECLARE v_balance_amount DECIMAL(14,2);
    DECLARE v_payment_status VARCHAR(20);
    DECLARE v_voucher_id INT UNSIGNED DEFAULT 0;
    DECLARE v_cash_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_sales_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_ar_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_cgst_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_sgst_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_igst_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_round_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_wh_id INT UNSIGNED;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 p_error = MESSAGE_TEXT;
        ROLLBACK;
    END;

    SET p_error = '';
    SET v_wh_id = p_warehouse_id;

    -- Default warehouse if 0
    IF v_wh_id = 0 OR v_wh_id IS NULL THEN
        SELECT id INTO v_wh_id FROM warehouses WHERE company_id = p_company_id AND status = 'Active' ORDER BY id ASC LIMIT 1;
    END IF;

    -- Active FY
    SELECT id INTO v_fy_id FROM bill_financial_years WHERE company_id = p_company_id AND is_active = 1 LIMIT 1;

    -- Sequence Document Type
    IF p_invoice_type = 'Retail POS' THEN
        SET v_doc_type = 'POS';
    ELSE
        SET v_doc_type = 'INV';
    END IF;

    -- Generate Next Document Number
    CALL sp_Bill_GetNextDocNumber(p_company_id, v_doc_type, p_invoice_no);

    -- Calculate balance and payment status
    SET v_balance_amount = p_grand_total - p_paid_amount;
    IF v_balance_amount <= 0 THEN
        SET v_payment_status = 'Paid';
        SET v_balance_amount = 0;
    ELSEIF p_paid_amount > 0 THEN
        SET v_payment_status = 'Partial';
    ELSE
        SET v_payment_status = 'Unpaid';
    END IF;

    START TRANSACTION;

    -- Insert Invoice Header
    INSERT INTO bill_sales_invoices (
        company_id, warehouse_id, fy_id, pos_shift_id, invoice_no,
        customer_id, customer_name, customer_mobile, customer_gstin,
        invoice_type, invoice_date, due_date, place_of_supply,
        total_taxable_amount, total_cgst, total_sgst, total_igst, total_cess,
        discount_amount, round_off, grand_total, paid_amount, balance_amount,
        payment_status, payment_method, status, remarks, created_by, created_at, updated_at
    ) VALUES (
        p_company_id, v_wh_id, v_fy_id, p_pos_shift_id, p_invoice_no,
        p_customer_id, p_customer_name, p_customer_mobile, p_customer_gstin,
        p_invoice_type, p_invoice_date, p_due_date, p_place_of_supply,
        p_total_taxable_amount, p_total_cgst, p_total_sgst, p_total_igst, p_total_cess,
        p_discount_amount, p_round_off, p_grand_total, p_paid_amount, v_balance_amount,
        v_payment_status, p_payment_method, 'Posted', p_remarks, p_user_id, NOW(), NOW()
    );

    SET p_new_id = LAST_INSERT_ID();

    -- Insert Invoice Items and Update Warehouse Stock & Stock Ledger
    IF p_items_json IS NOT NULL AND JSON_LENGTH(p_items_json) > 0 THEN
        INSERT INTO bill_sales_invoice_items (
            invoice_id, product_id, item_name, sku, barcode, hsn_code,
            quantity, unit, unit_price, discount_percent, discount_amount,
            taxable_value, gst_rate, cgst_rate, cgst_amount, sgst_rate, sgst_amount,
            igst_rate, igst_amount, cess_amount, total_amount
        )
        SELECT 
            p_new_id,
            jt.product_id,
            jt.item_name,
            jt.sku,
            jt.barcode,
            jt.hsn_code,
            jt.quantity,
            jt.unit,
            jt.unit_price,
            jt.discount_percent,
            jt.discount_amount,
            jt.taxable_value,
            jt.gst_rate,
            jt.cgst_rate,
            jt.cgst_amount,
            jt.sgst_rate,
            jt.sgst_amount,
            jt.igst_rate,
            jt.igst_amount,
            jt.cess_amount,
            jt.total_amount
        FROM JSON_TABLE(
            p_items_json,
            '$[*]' COLUMNS (
                product_id       INT UNSIGNED   PATH '$.productId',
                item_name        VARCHAR(255)   PATH '$.itemName',
                sku              VARCHAR(100)   PATH '$.sku',
                barcode          VARCHAR(100)   PATH '$.barcode',
                hsn_code         VARCHAR(20)    PATH '$.hsnCode',
                quantity         DECIMAL(14,4)  PATH '$.quantity',
                unit             VARCHAR(50)    PATH '$.unit',
                unit_price       DECIMAL(14,2)  PATH '$.unitPrice',
                discount_percent DECIMAL(5,2)   PATH '$.discountPercent',
                discount_amount  DECIMAL(14,2)  PATH '$.discountAmount',
                taxable_value    DECIMAL(14,2)  PATH '$.taxableValue',
                gst_rate         DECIMAL(5,2)   PATH '$.gstRate',
                cgst_rate        DECIMAL(5,2)   PATH '$.cgstRate',
                cgst_amount      DECIMAL(14,2)  PATH '$.cgstAmount',
                sgst_rate        DECIMAL(5,2)   PATH '$.sgstRate',
                sgst_amount      DECIMAL(14,2)  PATH '$.sgstAmount',
                igst_rate        DECIMAL(5,2)   PATH '$.igstRate',
                igst_amount      DECIMAL(14,2)  PATH '$.igstAmount',
                cess_amount      DECIMAL(14,2)  PATH '$.cessAmount',
                total_amount     DECIMAL(14,2)  PATH '$.totalAmount'
            )
        ) AS jt;

        -- Update Stock & Ledger if valid warehouse exists
        IF v_wh_id > 0 THEN
            -- Deduct stock in warehouse_stock
            INSERT INTO warehouse_stock (company_id, warehouse_id, product_id, available_qty, variant_key, updated_at)
            SELECT p_company_id, v_wh_id, jt.product_id, 0, 0, NOW()
            FROM JSON_TABLE(p_items_json, '$[*]' COLUMNS (product_id INT UNSIGNED PATH '$.productId')) AS jt
            WHERE jt.product_id > 0
            ON DUPLICATE KEY UPDATE available_qty = available_qty;

            UPDATE warehouse_stock ws
            JOIN JSON_TABLE(p_items_json, '$[*]' COLUMNS (
                product_id INT UNSIGNED PATH '$.productId',
                quantity DECIMAL(14,4) PATH '$.quantity'
            )) AS jt ON ws.warehouse_id = v_wh_id AND ws.product_id = jt.product_id
            SET ws.available_qty = GREATEST(0, ws.available_qty - jt.quantity);

            -- Append to stock_ledger
            INSERT INTO stock_ledger (
                company_id, transaction_date, warehouse_id, product_id,
                transaction_type, reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_at, created_by
            )
            SELECT 
                p_company_id,
                p_invoice_date,
                v_wh_id,
                jt.product_id,
                IF(p_invoice_type = 'Retail POS', 'POS Sale', 'Billing Invoice'),
                p_invoice_no,
                0,
                jt.quantity,
                COALESCE((SELECT available_qty FROM warehouse_stock WHERE warehouse_id = v_wh_id AND product_id = jt.product_id LIMIT 1), 0),
                jt.unit_price,
                CONCAT('Invoice ', p_invoice_no),
                NOW(),
                p_user_id
            FROM JSON_TABLE(
                p_items_json,
                '$[*]' COLUMNS (
                    product_id INT UNSIGNED PATH '$.productId',
                    quantity DECIMAL(14,4) PATH '$.quantity',
                    unit_price DECIMAL(14,2) PATH '$.unitPrice'
                )
            ) AS jt
            WHERE jt.product_id > 0;
        END IF;
    END IF;

    -- Update Customer Outstanding Balance if registered customer
    IF p_customer_id > 0 THEN
        UPDATE bill_customers
        SET current_balance = current_balance + v_balance_amount, updated_at = NOW()
        WHERE id = p_customer_id AND company_id = p_company_id;
    END IF;

    -- Update POS Shift Totals if counter sale
    IF p_pos_shift_id > 0 THEN
        IF p_payment_method = 'Cash' THEN
            UPDATE bill_pos_shifts SET cash_sales_total = cash_sales_total + p_paid_amount WHERE id = p_pos_shift_id;
        ELSEIF p_payment_method = 'UPI' THEN
            UPDATE bill_pos_shifts SET upi_sales_total = upi_sales_total + p_paid_amount WHERE id = p_pos_shift_id;
        ELSEIF p_payment_method = 'Card' THEN
            UPDATE bill_pos_shifts SET card_sales_total = card_sales_total + p_paid_amount WHERE id = p_pos_shift_id;
        END IF;
    END IF;

    -- ── Double-Entry Balanced Voucher ──
    SELECT id INTO v_cash_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '1110' LIMIT 1;
    SELECT id INTO v_ar_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '1200' LIMIT 1;
    SELECT id INTO v_sales_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '4100' LIMIT 1;
    SELECT id INTO v_cgst_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '2210' LIMIT 1;
    SELECT id INTO v_sgst_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '2220' LIMIT 1;
    SELECT id INTO v_igst_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '2230' LIMIT 1;
    SELECT id INTO v_round_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '4900' LIMIT 1;

    IF v_sales_acc_id > 0 THEN
        INSERT INTO bill_vouchers (
            company_id, fy_id, voucher_no, voucher_type, voucher_date,
            reference_type, reference_id, narration, total_amount, is_posted, posted_at, created_by, created_at
        ) VALUES (
            p_company_id, v_fy_id, CONCAT('V-', p_invoice_no), 'Sales', p_invoice_date,
            'bill_sales_invoices', p_new_id, CONCAT('Sales Invoice ', p_invoice_no, ' for ', p_customer_name),
            p_grand_total, 1, NOW(), p_user_id, NOW()
        );
        SET v_voucher_id = LAST_INSERT_ID();

        -- Debit: Cash/Bank (Paid)
        IF p_paid_amount > 0 AND v_cash_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_cash_acc_id, p_paid_amount, 0, 'Receipt against invoice');
            UPDATE bill_chart_of_accounts SET current_debit = current_debit + p_paid_amount WHERE id = v_cash_acc_id;
        END IF;

        -- Debit: Accounts Receivable (Unpaid balance)
        IF v_balance_amount > 0 AND v_ar_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_ar_acc_id, v_balance_amount, 0, 'Receivable against invoice');
            UPDATE bill_chart_of_accounts SET current_debit = current_debit + v_balance_amount WHERE id = v_ar_acc_id;
        END IF;

        -- Credit: Sales Revenue
        IF p_total_taxable_amount > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_sales_acc_id, 0, p_total_taxable_amount, 'Sales revenue');
            UPDATE bill_chart_of_accounts SET current_credit = current_credit + p_total_taxable_amount WHERE id = v_sales_acc_id;
        END IF;

        -- Credit: Output CGST
        IF p_total_cgst > 0 AND v_cgst_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_cgst_acc_id, 0, p_total_cgst, 'Output CGST');
            UPDATE bill_chart_of_accounts SET current_credit = current_credit + p_total_cgst WHERE id = v_cgst_acc_id;
        END IF;

        -- Credit: Output SGST
        IF p_total_sgst > 0 AND v_sgst_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_sgst_acc_id, 0, p_total_sgst, 'Output SGST');
            UPDATE bill_chart_of_accounts SET current_credit = current_credit + p_total_sgst WHERE id = v_sgst_acc_id;
        END IF;

        -- Credit: Output IGST
        IF p_total_igst > 0 AND v_igst_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_igst_acc_id, 0, p_total_igst, 'Output IGST');
            UPDATE bill_chart_of_accounts SET current_credit = current_credit + p_total_igst WHERE id = v_igst_acc_id;
        END IF;

        -- Round Off Entry
        IF p_round_off != 0 AND v_round_acc_id > 0 THEN
            IF p_round_off > 0 THEN
                INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
                VALUES (v_voucher_id, v_round_acc_id, 0, p_round_off, 'Round off gain');
                UPDATE bill_chart_of_accounts SET current_credit = current_credit + p_round_off WHERE id = v_round_acc_id;
            ELSE
                INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
                VALUES (v_voucher_id, v_round_acc_id, ABS(p_round_off), 0, 'Round off discount');
                UPDATE bill_chart_of_accounts SET current_debit = current_debit + ABS(p_round_off) WHERE id = v_round_acc_id;
            END IF;
        END IF;
    END IF;

    COMMIT;
END$$

-- -----------------------------------------------------------------------------
-- 2. Sales Invoices GetAll
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_SalesInvoice_GetAll;
DELIMITER $$
CREATE PROCEDURE sp_Bill_SalesInvoice_GetAll(
    IN p_company_id     INT UNSIGNED,
    IN p_search         VARCHAR(100),
    IN p_invoice_type   VARCHAR(30),
    IN p_payment_status VARCHAR(20),
    IN p_from_date      DATE,
    IN p_to_date        DATE,
    IN p_page           INT,
    IN p_page_size      INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;

    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_invoice_type IS NULL THEN SET p_invoice_type = ''; END IF;
    IF p_payment_status IS NULL THEN SET p_payment_status = ''; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM bill_sales_invoices
    WHERE company_id = p_company_id
      AND (p_invoice_type = '' OR invoice_type = p_invoice_type)
      AND (p_payment_status = '' OR payment_status = p_payment_status)
      AND (p_from_date IS NULL OR invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR invoice_date <= p_to_date)
      AND (invoice_no LIKE CONCAT('%', p_search, '%') 
           OR customer_name LIKE CONCAT('%', p_search, '%') 
           OR customer_mobile LIKE CONCAT('%', p_search, '%'));

    -- Items
    SELECT i.*,
           w.warehouse_name,
           (SELECT COUNT(*) FROM bill_sales_invoice_items WHERE invoice_id = i.id) AS items_count
    FROM bill_sales_invoices i
    LEFT JOIN warehouses w ON i.warehouse_id = w.id
    WHERE i.company_id = p_company_id
      AND (p_invoice_type = '' OR i.invoice_type = p_invoice_type)
      AND (p_payment_status = '' OR i.payment_status = p_payment_status)
      AND (p_from_date IS NULL OR i.invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR i.invoice_date <= p_to_date)
      AND (i.invoice_no LIKE CONCAT('%', p_search, '%') 
           OR i.customer_name LIKE CONCAT('%', p_search, '%') 
           OR i.customer_mobile LIKE CONCAT('%', p_search, '%'))
    ORDER BY i.id DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

-- -----------------------------------------------------------------------------
-- 3. Sales Invoice GetById
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_SalesInvoice_GetById;
DELIMITER $$
CREATE PROCEDURE sp_Bill_SalesInvoice_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id         INT UNSIGNED
)
BEGIN
    -- 1. Invoice Header
    SELECT i.*, w.warehouse_name, c.billing_address, c.shipping_address, c.city, c.state_code
    FROM bill_sales_invoices i
    LEFT JOIN warehouses w ON i.warehouse_id = w.id
    LEFT JOIN bill_customers c ON i.customer_id = c.id
    WHERE i.id = p_id AND i.company_id = p_company_id;

    -- 2. Line Items
    SELECT *
    FROM bill_sales_invoice_items
    WHERE invoice_id = p_id;

    -- 3. Double-entry Voucher
    SELECT v.*
    FROM bill_vouchers v
    WHERE v.reference_type = 'bill_sales_invoices' AND v.reference_id = p_id AND v.company_id = p_company_id;
END$$

-- -----------------------------------------------------------------------------
-- 4. Purchase Bill Save
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_PurchaseBill_Save;
DELIMITER $$
CREATE PROCEDURE sp_Bill_PurchaseBill_Save(
    IN p_company_id             INT UNSIGNED,
    IN p_warehouse_id           INT UNSIGNED,
    IN p_supplier_id           INT UNSIGNED,
    IN p_supplier_name         VARCHAR(200),
    IN p_supplier_bill_no      VARCHAR(100),
    IN p_bill_date             DATE,
    IN p_due_date              DATE,
    IN p_total_taxable_amount  DECIMAL(14,2),
    IN p_total_cgst            DECIMAL(14,2),
    IN p_total_sgst            DECIMAL(14,2),
    IN p_total_igst            DECIMAL(14,2),
    IN p_round_off             DECIMAL(6,2),
    IN p_grand_total           DECIMAL(14,2),
    IN p_paid_amount           DECIMAL(14,2),
    IN p_remarks               TEXT,
    IN p_user_id               INT UNSIGNED,
    IN p_items_json            JSON,
    OUT p_new_id               INT UNSIGNED,
    OUT p_bill_no              VARCHAR(100),
    OUT p_error                VARCHAR(255)
)
BEGIN
    DECLARE v_fy_id INT UNSIGNED DEFAULT 0;
    DECLARE v_balance_amount DECIMAL(14,2);
    DECLARE v_payment_status VARCHAR(20);
    DECLARE v_voucher_id INT UNSIGNED DEFAULT 0;
    DECLARE v_wh_id INT UNSIGNED;
    DECLARE v_pur_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_in_cgst_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_in_sgst_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_in_igst_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_ap_acc_id INT UNSIGNED DEFAULT 0;
    DECLARE v_cash_acc_id INT UNSIGNED DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 p_error = MESSAGE_TEXT;
        ROLLBACK;
    END;

    SET p_error = '';
    SET v_wh_id = p_warehouse_id;

    -- Default warehouse
    IF v_wh_id = 0 OR v_wh_id IS NULL THEN
        SELECT id INTO v_wh_id FROM warehouses WHERE company_id = p_company_id AND status = 'Active' ORDER BY id ASC LIMIT 1;
    END IF;

    -- Active FY
    SELECT id INTO v_fy_id FROM bill_financial_years WHERE company_id = p_company_id AND is_active = 1 LIMIT 1;

    -- Generate Next Document Number
    CALL sp_Bill_GetNextDocNumber(p_company_id, 'PUR', p_bill_no);

    -- Calculate balance & payment status
    SET v_balance_amount = p_grand_total - p_paid_amount;
    IF v_balance_amount <= 0 THEN
        SET v_payment_status = 'Paid';
        SET v_balance_amount = 0;
    ELSEIF p_paid_amount > 0 THEN
        SET v_payment_status = 'Partial';
    ELSE
        SET v_payment_status = 'Unpaid';
    END IF;

    START TRANSACTION;

    INSERT INTO bill_purchase_bills (
        company_id, warehouse_id, fy_id, bill_no, supplier_bill_no,
        supplier_id, supplier_name, bill_date, due_date,
        total_taxable_amount, total_cgst, total_sgst, total_igst, round_off,
        grand_total, paid_amount, balance_amount, payment_status, status, remarks, created_by, created_at, updated_at
    ) VALUES (
        p_company_id, v_wh_id, v_fy_id, p_bill_no, p_supplier_bill_no,
        p_supplier_id, p_supplier_name, p_bill_date, p_due_date,
        p_total_taxable_amount, p_total_cgst, p_total_sgst, p_total_igst, p_round_off,
        p_grand_total, p_paid_amount, v_balance_amount, v_payment_status, 'Posted', p_remarks, p_user_id, NOW(), NOW()
    );

    SET p_new_id = LAST_INSERT_ID();

    -- Insert Items
    IF p_items_json IS NOT NULL AND JSON_LENGTH(p_items_json) > 0 THEN
        INSERT INTO bill_purchase_bill_items (
            bill_id, product_id, item_name, hsn_code, quantity, unit,
            purchase_rate, taxable_value, gst_rate, cgst_rate, cgst_amount,
            sgst_rate, sgst_amount, igst_rate, igst_amount, total_amount
        )
        SELECT 
            p_new_id,
            jt.product_id,
            jt.item_name,
            jt.hsn_code,
            jt.quantity,
            jt.unit,
            jt.purchase_rate,
            jt.taxable_value,
            jt.gst_rate,
            jt.cgst_rate,
            jt.cgst_amount,
            jt.sgst_rate,
            jt.sgst_amount,
            jt.igst_rate,
            jt.igst_amount,
            jt.total_amount
        FROM JSON_TABLE(
            p_items_json,
            '$[*]' COLUMNS (
                product_id    INT UNSIGNED   PATH '$.productId',
                item_name     VARCHAR(255)   PATH '$.itemName',
                hsn_code      VARCHAR(20)    PATH '$.hsnCode',
                quantity      DECIMAL(14,4)  PATH '$.quantity',
                unit          VARCHAR(50)    PATH '$.unit',
                purchase_rate DECIMAL(14,2)  PATH '$.purchaseRate',
                taxable_value DECIMAL(14,2)  PATH '$.taxableValue',
                gst_rate      DECIMAL(5,2)   PATH '$.gstRate',
                cgst_rate     DECIMAL(5,2)   PATH '$.cgstRate',
                cgst_amount   DECIMAL(14,2)  PATH '$.cgstAmount',
                sgst_rate     DECIMAL(5,2)   PATH '$.sgstRate',
                sgst_amount   DECIMAL(14,2)  PATH '$.sgstAmount',
                igst_rate     DECIMAL(5,2)   PATH '$.igstRate',
                igst_amount   DECIMAL(14,2)  PATH '$.igstAmount',
                total_amount  DECIMAL(14,2)  PATH '$.totalAmount'
            )
        ) AS jt;

        -- Increment warehouse_stock & append stock_ledger
        IF v_wh_id > 0 THEN
            INSERT INTO warehouse_stock (company_id, warehouse_id, product_id, available_qty, variant_key, updated_at)
            SELECT p_company_id, v_wh_id, jt.product_id, 0, 0, NOW()
            FROM JSON_TABLE(p_items_json, '$[*]' COLUMNS (product_id INT UNSIGNED PATH '$.productId')) AS jt
            WHERE jt.product_id > 0
            ON DUPLICATE KEY UPDATE available_qty = available_qty;

            UPDATE warehouse_stock ws
            JOIN JSON_TABLE(p_items_json, '$[*]' COLUMNS (
                product_id INT UNSIGNED PATH '$.productId',
                quantity DECIMAL(14,4) PATH '$.quantity'
            )) AS jt ON ws.warehouse_id = v_wh_id AND ws.product_id = jt.product_id
            SET ws.available_qty = ws.available_qty + jt.quantity;

            INSERT INTO stock_ledger (
                company_id, transaction_date, warehouse_id, product_id,
                transaction_type, reference_number, in_qty, out_qty, balance_qty, rate, remarks, created_at, created_by
            )
            SELECT 
                p_company_id,
                p_bill_date,
                v_wh_id,
                jt.product_id,
                'Purchase Bill',
                p_bill_no,
                jt.quantity,
                0,
                COALESCE((SELECT available_qty FROM warehouse_stock WHERE warehouse_id = v_wh_id AND product_id = jt.product_id LIMIT 1), 0),
                jt.purchase_rate,
                CONCAT('Purchase Bill ', p_bill_no),
                NOW(),
                p_user_id
            FROM JSON_TABLE(
                p_items_json,
                '$[*]' COLUMNS (
                    product_id INT UNSIGNED PATH '$.productId',
                    quantity DECIMAL(14,4) PATH '$.quantity',
                    purchase_rate DECIMAL(14,2) PATH '$.purchaseRate'
                )
            ) AS jt
            WHERE jt.product_id > 0;
        END IF;
    END IF;

    -- Update Supplier Outstanding Balance
    IF p_supplier_id > 0 THEN
        UPDATE bill_suppliers
        SET current_balance = current_balance + v_balance_amount, updated_at = NOW()
        WHERE id = p_supplier_id AND company_id = p_company_id;
    END IF;

    -- Double Entry Voucher:
    -- Debit: Purchases (5100), Debit: Input CGST (1310), Input SGST (1320), Input IGST (1330)
    -- Credit: Accounts Payable (2100 - Balance), Credit: Cash/Bank (Paid)
    SELECT id INTO v_pur_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '5100' LIMIT 1;
    SELECT id INTO v_in_cgst_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '1310' LIMIT 1;
    SELECT id INTO v_in_sgst_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '1320' LIMIT 1;
    SELECT id INTO v_in_igst_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '1330' LIMIT 1;
    SELECT id INTO v_ap_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '2100' LIMIT 1;
    SELECT id INTO v_cash_acc_id FROM bill_chart_of_accounts WHERE company_id = p_company_id AND account_code = '1110' LIMIT 1;

    IF v_pur_acc_id > 0 THEN
        INSERT INTO bill_vouchers (
            company_id, fy_id, voucher_no, voucher_type, voucher_date,
            reference_type, reference_id, narration, total_amount, is_posted, posted_at, created_by, created_at
        ) VALUES (
            p_company_id, v_fy_id, CONCAT('V-', p_bill_no), 'Purchase', p_bill_date,
            'bill_purchase_bills', p_new_id, CONCAT('Purchase Bill ', p_bill_no, ' from ', p_supplier_name),
            p_grand_total, 1, NOW(), p_user_id, NOW()
        );
        SET v_voucher_id = LAST_INSERT_ID();

        -- Debit Purchases
        INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
        VALUES (v_voucher_id, v_pur_acc_id, p_total_taxable_amount, 0, 'Purchase goods');
        UPDATE bill_chart_of_accounts SET current_debit = current_debit + p_total_taxable_amount WHERE id = v_pur_acc_id;

        -- Debit Input CGST
        IF p_total_cgst > 0 AND v_in_cgst_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_in_cgst_acc_id, p_total_cgst, 0, 'Input CGST');
            UPDATE bill_chart_of_accounts SET current_debit = current_debit + p_total_cgst WHERE id = v_in_cgst_acc_id;
        END IF;

        -- Debit Input SGST
        IF p_total_sgst > 0 AND v_in_sgst_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_in_sgst_acc_id, p_total_sgst, 0, 'Input SGST');
            UPDATE bill_chart_of_accounts SET current_debit = current_debit + p_total_sgst WHERE id = v_in_sgst_acc_id;
        END IF;

        -- Debit Input IGST
        IF p_total_igst > 0 AND v_in_igst_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_in_igst_acc_id, p_total_igst, 0, 'Input IGST');
            UPDATE bill_chart_of_accounts SET current_debit = current_debit + p_total_igst WHERE id = v_in_igst_acc_id;
        END IF;

        -- Credit Accounts Payable
        IF v_balance_amount > 0 AND v_ap_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_ap_acc_id, 0, v_balance_amount, 'Payable to supplier');
            UPDATE bill_chart_of_accounts SET current_credit = current_credit + v_balance_amount WHERE id = v_ap_acc_id;
        END IF;

        -- Credit Cash/Bank if paid
        IF p_paid_amount > 0 AND v_cash_acc_id > 0 THEN
            INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
            VALUES (v_voucher_id, v_cash_acc_id, 0, p_paid_amount, 'Payment for purchase');
            UPDATE bill_chart_of_accounts SET current_credit = current_credit + p_paid_amount WHERE id = v_cash_acc_id;
        END IF;
    END IF;

    COMMIT;
END$$

-- -----------------------------------------------------------------------------
-- 5. Purchase Bills GetAll
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_PurchaseBill_GetAll;
DELIMITER $$
CREATE PROCEDURE sp_Bill_PurchaseBill_GetAll(
    IN p_company_id     INT UNSIGNED,
    IN p_search         VARCHAR(100),
    IN p_payment_status VARCHAR(20),
    IN p_from_date      DATE,
    IN p_to_date        DATE,
    IN p_page           INT,
    IN p_page_size      INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;

    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_payment_status IS NULL THEN SET p_payment_status = ''; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM bill_purchase_bills
    WHERE company_id = p_company_id
      AND (p_payment_status = '' OR payment_status = p_payment_status)
      AND (p_from_date IS NULL OR bill_date >= p_from_date)
      AND (p_to_date IS NULL OR bill_date <= p_to_date)
      AND (bill_no LIKE CONCAT('%', p_search, '%') 
           OR supplier_name LIKE CONCAT('%', p_search, '%') 
           OR supplier_bill_no LIKE CONCAT('%', p_search, '%'));

    -- Items
    SELECT b.*,
           w.warehouse_name,
           (SELECT COUNT(*) FROM bill_purchase_bill_items WHERE bill_id = b.id) AS items_count
    FROM bill_purchase_bills b
    LEFT JOIN warehouses w ON b.warehouse_id = w.id
    WHERE b.company_id = p_company_id
      AND (p_payment_status = '' OR b.payment_status = p_payment_status)
      AND (p_from_date IS NULL OR b.bill_date >= p_from_date)
      AND (p_to_date IS NULL OR b.bill_date <= p_to_date)
      AND (b.bill_no LIKE CONCAT('%', p_search, '%') 
           OR b.supplier_name LIKE CONCAT('%', p_search, '%') 
           OR b.supplier_bill_no LIKE CONCAT('%', p_search, '%'))
    ORDER BY b.id DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

-- -----------------------------------------------------------------------------
-- 6. Parties CRUD (Customers & Suppliers)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Customer_Save;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Customer_Save(
    IN p_id             INT UNSIGNED,
    IN p_company_id     INT UNSIGNED,
    IN p_customer_name  VARCHAR(200),
    IN p_customer_type  VARCHAR(20),
    IN p_mobile         VARCHAR(20),
    IN p_email          VARCHAR(150),
    IN p_gstin          VARCHAR(20),
    IN p_pan            VARCHAR(20),
    IN p_billing_addr   TEXT,
    IN p_shipping_addr  TEXT,
    IN p_city           VARCHAR(100),
    IN p_state_code     VARCHAR(10),
    IN p_credit_limit   DECIMAL(14,2),
    IN p_credit_days    INT,
    IN p_opening_bal    DECIMAL(14,2),
    IN p_user_id        INT UNSIGNED,
    OUT p_new_id        INT UNSIGNED,
    OUT p_error         VARCHAR(255)
)
BEGIN
    DECLARE v_code VARCHAR(50);
    SET p_error = '';

    IF p_id = 0 OR p_id IS NULL THEN
        SELECT CONCAT('CUST-', LPAD(COALESCE(MAX(id), 0) + 1, 4, '0')) INTO v_code FROM bill_customers WHERE company_id = p_company_id;
        INSERT INTO bill_customers (
            company_id, customer_code, customer_name, customer_type, mobile, email,
            gstin, pan, billing_address, shipping_address, city, state_code,
            credit_limit, credit_days, opening_balance, current_balance, is_active, created_by, created_at, updated_at
        ) VALUES (
            p_company_id, v_code, p_customer_name, p_customer_type, p_mobile, p_email,
            p_gstin, p_pan, p_billing_addr, p_shipping_addr, p_city, p_state_code,
            p_credit_limit, p_credit_days, p_opening_bal, p_opening_bal, 1, p_user_id, NOW(), NOW()
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE bill_customers SET
            customer_name = p_customer_name, customer_type = p_customer_type, mobile = p_mobile, email = p_email,
            gstin = p_gstin, pan = p_pan, billing_address = p_billing_addr, shipping_address = p_shipping_addr,
            city = p_city, state_code = p_state_code, credit_limit = p_credit_limit, credit_days = p_credit_days,
            updated_at = NOW()
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    END IF;
END$$

DROP PROCEDURE IF EXISTS sp_Bill_Supplier_Save;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Supplier_Save(
    IN p_id             INT UNSIGNED,
    IN p_company_id     INT UNSIGNED,
    IN p_supplier_name  VARCHAR(200),
    IN p_contact_person VARCHAR(150),
    IN p_mobile         VARCHAR(20),
    IN p_email          VARCHAR(150),
    IN p_gstin          VARCHAR(20),
    IN p_pan            VARCHAR(20),
    IN p_address        TEXT,
    IN p_city           VARCHAR(100),
    IN p_state_code     VARCHAR(10),
    IN p_bank_name      VARCHAR(150),
    IN p_account_no     VARCHAR(50),
    IN p_ifsc           VARCHAR(20),
    IN p_payment_days   INT,
    IN p_opening_bal    DECIMAL(14,2),
    IN p_user_id        INT UNSIGNED,
    OUT p_new_id        INT UNSIGNED,
    OUT p_error         VARCHAR(255)
)
BEGIN
    DECLARE v_code VARCHAR(50);
    SET p_error = '';

    IF p_id = 0 OR p_id IS NULL THEN
        SELECT CONCAT('SUP-', LPAD(COALESCE(MAX(id), 0) + 1, 4, '0')) INTO v_code FROM bill_suppliers WHERE company_id = p_company_id;
        INSERT INTO bill_suppliers (
            company_id, supplier_code, supplier_name, contact_person, mobile, email,
            gstin, pan, address, city, state_code, bank_name, account_no, ifsc,
            payment_terms_days, opening_balance, current_balance, is_active, created_by, created_at, updated_at
        ) VALUES (
            p_company_id, v_code, p_supplier_name, p_contact_person, p_mobile, p_email,
            p_gstin, p_pan, p_address, p_city, p_state_code, p_bank_name, p_account_no, p_ifsc,
            p_payment_days, p_opening_bal, p_opening_bal, 1, p_user_id, NOW(), NOW()
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE bill_suppliers SET
            supplier_name = p_supplier_name, contact_person = p_contact_person, mobile = p_mobile, email = p_email,
            gstin = p_gstin, pan = p_pan, address = p_address, city = p_city, state_code = p_state_code,
            bank_name = p_bank_name, account_no = p_account_no, ifsc = p_ifsc, payment_terms_days = p_payment_days,
            updated_at = NOW()
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    END IF;
END$$

-- -----------------------------------------------------------------------------
-- 7. Double-Entry Journal Voucher Save
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_JournalVoucher_Save;
DELIMITER $$
CREATE PROCEDURE sp_Bill_JournalVoucher_Save(
    IN p_company_id     INT UNSIGNED,
    IN p_voucher_date   DATE,
    IN p_narration      TEXT,
    IN p_user_id        INT UNSIGNED,
    IN p_entries_json   JSON,
    OUT p_new_id        INT UNSIGNED,
    OUT p_voucher_no    VARCHAR(100),
    OUT p_error         VARCHAR(255)
)
BEGIN
    DECLARE v_fy_id INT UNSIGNED DEFAULT 0;
    DECLARE v_total_debit DECIMAL(14,2) DEFAULT 0;
    DECLARE v_total_credit DECIMAL(14,2) DEFAULT 0;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        GET DIAGNOSTICS CONDITION 1 p_error = MESSAGE_TEXT;
        ROLLBACK;
    END;

    SET p_error = '';

    -- Validate Debit == Credit
    SELECT SUM(debit_amount), SUM(credit_amount)
    INTO v_total_debit, v_total_credit
    FROM JSON_TABLE(
        p_entries_json,
        '$[*]' COLUMNS (
            debit_amount  DECIMAL(14,2) PATH '$.debitAmount',
            credit_amount DECIMAL(14,2) PATH '$.creditAmount'
        )
    ) AS jt;

    IF v_total_debit != v_total_credit OR v_total_debit <= 0 THEN
        SET p_error = CONCAT('Double-entry imbalance: Total Debit (₹', v_total_debit, ') does not equal Total Credit (₹', v_total_credit, ')');
    ELSE
        SELECT id INTO v_fy_id FROM bill_financial_years WHERE company_id = p_company_id AND is_active = 1 LIMIT 1;
        CALL sp_Bill_GetNextDocNumber(p_company_id, 'JV', p_voucher_no);

        START TRANSACTION;

        INSERT INTO bill_vouchers (
            company_id, fy_id, voucher_no, voucher_type, voucher_date,
            reference_type, reference_id, narration, total_amount, is_posted, posted_at, created_by, created_at
        ) VALUES (
            p_company_id, v_fy_id, p_voucher_no, 'Journal', p_voucher_date,
            'manual', 0, p_narration, v_total_debit, 1, NOW(), p_user_id, NOW()
        );
        SET p_new_id = LAST_INSERT_ID();

        INSERT INTO bill_voucher_entries (voucher_id, account_id, debit_amount, credit_amount, entry_narration)
        SELECT 
            p_new_id,
            jt.account_id,
            jt.debit_amount,
            jt.credit_amount,
            jt.entry_narration
        FROM JSON_TABLE(
            p_entries_json,
            '$[*]' COLUMNS (
                account_id      INT UNSIGNED  PATH '$.accountId',
                debit_amount    DECIMAL(14,2) PATH '$.debitAmount',
                credit_amount   DECIMAL(14,2) PATH '$.creditAmount',
                entry_narration VARCHAR(255)  PATH '$.entryNarration'
            )
        ) AS jt;

        -- Update Account Balances
        UPDATE bill_chart_of_accounts coa
        JOIN JSON_TABLE(p_entries_json, '$[*]' COLUMNS (
            account_id INT UNSIGNED PATH '$.accountId',
            debit_amount DECIMAL(14,2) PATH '$.debitAmount',
            credit_amount DECIMAL(14,2) PATH '$.creditAmount'
        )) AS jt ON coa.id = jt.account_id
        SET coa.current_debit = coa.current_debit + jt.debit_amount,
            coa.current_credit = coa.current_credit + jt.credit_amount;

        COMMIT;
    END IF;
END$$

-- -----------------------------------------------------------------------------
-- 8. Trial Balance & Chart of Accounts
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_TrialBalance_Get;
DELIMITER $$
CREATE PROCEDURE sp_Bill_TrialBalance_Get(
    IN p_company_id INT UNSIGNED
)
BEGIN
    SELECT 
        coa.id,
        coa.account_code,
        coa.account_name,
        coa.account_type,
        ag.group_name,
        ag.classification,
        coa.current_debit AS total_debit,
        coa.current_credit AS total_credit,
        CASE 
            WHEN coa.current_debit > coa.current_credit THEN coa.current_debit - coa.current_credit
            ELSE 0 
        END AS net_debit,
        CASE 
            WHEN coa.current_credit > coa.current_debit THEN coa.current_credit - coa.current_debit
            ELSE 0 
        END AS net_credit
    FROM bill_chart_of_accounts coa
    LEFT JOIN bill_account_groups ag ON coa.group_id = ag.id
    WHERE coa.company_id = p_company_id AND coa.is_active = 1
    ORDER BY coa.account_code ASC;
END$$

-- -----------------------------------------------------------------------------
-- 9. GST Tax Summary (GSTR-1 & GSTR-3B)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Gst_GetSummary;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Gst_GetSummary(
    IN p_company_id INT UNSIGNED,
    IN p_from_date  DATE,
    IN p_to_date    DATE
)
BEGIN
    -- 1. GSTR-1 Outward Tax Breakdown by GST Rate
    SELECT 
        ii.gst_rate,
        SUM(ii.taxable_value) AS taxable_value,
        SUM(ii.cgst_amount) AS cgst_amount,
        SUM(ii.sgst_amount) AS sgst_amount,
        SUM(ii.igst_amount) AS igst_amount,
        SUM(ii.cess_amount) AS cess_amount,
        SUM(ii.total_amount) AS total_amount,
        COUNT(DISTINCT i.id) AS invoice_count
    FROM bill_sales_invoice_items ii
    JOIN bill_sales_invoices i ON ii.invoice_id = i.id
    WHERE i.company_id = p_company_id
      AND i.status = 'Posted'
      AND (p_from_date IS NULL OR i.invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR i.invoice_date <= p_to_date)
    GROUP BY ii.gst_rate
    ORDER BY ii.gst_rate ASC;

    -- 2. GSTR-3B Outward vs Eligible ITC Summary
    SELECT 
        COALESCE(SUM(i.total_taxable_amount), 0) AS outward_taxable,
        COALESCE(SUM(i.total_cgst + i.total_sgst + i.total_igst), 0) AS outward_tax,
        COALESCE((SELECT SUM(total_taxable_amount) FROM bill_purchase_bills WHERE company_id = p_company_id AND status = 'Posted' AND (p_from_date IS NULL OR bill_date >= p_from_date) AND (p_to_date IS NULL OR bill_date <= p_to_date)), 0) AS inward_taxable,
        COALESCE((SELECT SUM(total_cgst + total_sgst + total_igst) FROM bill_purchase_bills WHERE company_id = p_company_id AND status = 'Posted' AND (p_from_date IS NULL OR bill_date >= p_from_date) AND (p_to_date IS NULL OR bill_date <= p_to_date)), 0) AS eligible_itc
    FROM bill_sales_invoices i
    WHERE i.company_id = p_company_id
      AND i.status = 'Posted'
      AND (p_from_date IS NULL OR i.invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR i.invoice_date <= p_to_date);

    -- 3. HSN Summary
    SELECT 
        ii.hsn_code,
        ii.unit,
        SUM(ii.quantity) AS total_qty,
        SUM(ii.taxable_value) AS taxable_value,
        ii.gst_rate,
        SUM(ii.cgst_amount) AS cgst_amount,
        SUM(ii.sgst_amount) AS sgst_amount,
        SUM(ii.igst_amount) AS igst_amount,
        SUM(ii.total_amount) AS total_amount
    FROM bill_sales_invoice_items ii
    JOIN bill_sales_invoices i ON ii.invoice_id = i.id
    WHERE i.company_id = p_company_id
      AND i.status = 'Posted'
      AND (p_from_date IS NULL OR i.invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR i.invoice_date <= p_to_date)
    GROUP BY ii.hsn_code, ii.unit, ii.gst_rate
    ORDER BY ii.hsn_code ASC;
END$$

-- -----------------------------------------------------------------------------
-- 10. Billing Dashboard Metrics
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Dashboard_GetMetrics;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Dashboard_GetMetrics(
    IN p_company_id INT UNSIGNED,
    IN p_from_date  DATE,
    IN p_to_date    DATE
)
BEGIN
    -- 1. Period Sales & KPI Counts
    SELECT 
        COALESCE(SUM(i.grand_total), 0) AS total_revenue,
        COALESCE(SUM(i.paid_amount), 0) AS total_collected,
        COALESCE(SUM(i.balance_amount), 0) AS total_receivable,
        COUNT(i.id) AS total_invoices,
        COALESCE((SELECT SUM(balance_amount) FROM bill_purchase_bills WHERE company_id = p_company_id AND status = 'Posted'), 0) AS total_payable,
        COALESCE((SELECT SUM(grand_total) FROM bill_sales_invoices WHERE company_id = p_company_id AND invoice_date = CURDATE() AND status = 'Posted'), 0) AS today_sales
    FROM bill_sales_invoices i
    WHERE i.company_id = p_company_id
      AND i.status = 'Posted'
      AND (p_from_date IS NULL OR i.invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR i.invoice_date <= p_to_date);

    -- 2. Tender / Payment Method Breakdown
    SELECT 
        payment_method AS label,
        COALESCE(SUM(paid_amount), 0) AS value
    FROM bill_sales_invoices
    WHERE company_id = p_company_id
      AND status = 'Posted'
      AND (p_from_date IS NULL OR invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR invoice_date <= p_to_date)
    GROUP BY payment_method;

    -- 3. Top Selling Products
    SELECT 
        ii.product_id,
        ii.item_name,
        SUM(ii.quantity) AS total_sold_qty,
        SUM(ii.total_amount) AS total_sold_value
    FROM bill_sales_invoice_items ii
    JOIN bill_sales_invoices i ON ii.invoice_id = i.id
    WHERE i.company_id = p_company_id
      AND i.status = 'Posted'
      AND (p_from_date IS NULL OR i.invoice_date >= p_from_date)
      AND (p_to_date IS NULL OR i.invoice_date <= p_to_date)
    GROUP BY ii.product_id, ii.item_name
    ORDER BY total_sold_value DESC
    LIMIT 5;
END$$

DELIMITER ;
