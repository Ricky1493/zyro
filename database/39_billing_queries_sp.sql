-- =============================================================================
-- Phase 9 Supplementary: Billing Query Stored Procedures
-- Database: admin_zyro
-- =============================================================================

USE admin_zyro;

-- -----------------------------------------------------------------------------
-- 1. Customers GetAll (Paginated & Searchable)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Customer_GetAll;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Customer_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search     VARCHAR(100),
    IN p_page       INT,
    IN p_page_size  INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    IF p_search IS NULL THEN SET p_search = ''; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM bill_customers
    WHERE company_id = p_company_id
      AND (p_search = '' 
           OR customer_name LIKE CONCAT('%', p_search, '%')
           OR customer_code LIKE CONCAT('%', p_search, '%')
           OR mobile LIKE CONCAT('%', p_search, '%')
           OR gstin LIKE CONCAT('%', p_search, '%'));

    -- Paginated Rows
    SELECT *
    FROM bill_customers
    WHERE company_id = p_company_id
      AND (p_search = '' 
           OR customer_name LIKE CONCAT('%', p_search, '%')
           OR customer_code LIKE CONCAT('%', p_search, '%')
           OR mobile LIKE CONCAT('%', p_search, '%')
           OR gstin LIKE CONCAT('%', p_search, '%'))
    ORDER BY id DESC
    LIMIT p_page_size OFFSET v_offset;
END$$
DELIMITER ;

-- -----------------------------------------------------------------------------
-- 2. Suppliers GetAll (Paginated & Searchable)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Supplier_GetAll;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Supplier_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search     VARCHAR(100),
    IN p_page       INT,
    IN p_page_size  INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    IF p_search IS NULL THEN SET p_search = ''; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM bill_suppliers
    WHERE company_id = p_company_id
      AND (p_search = '' 
           OR supplier_name LIKE CONCAT('%', p_search, '%')
           OR supplier_code LIKE CONCAT('%', p_search, '%')
           OR contact_person LIKE CONCAT('%', p_search, '%')
           OR mobile LIKE CONCAT('%', p_search, '%')
           OR gstin LIKE CONCAT('%', p_search, '%'));

    -- Paginated Rows
    SELECT *
    FROM bill_suppliers
    WHERE company_id = p_company_id
      AND (p_search = '' 
           OR supplier_name LIKE CONCAT('%', p_search, '%')
           OR supplier_code LIKE CONCAT('%', p_search, '%')
           OR contact_person LIKE CONCAT('%', p_search, '%')
           OR mobile LIKE CONCAT('%', p_search, '%')
           OR gstin LIKE CONCAT('%', p_search, '%'))
    ORDER BY id DESC
    LIMIT p_page_size OFFSET v_offset;
END$$
DELIMITER ;

-- -----------------------------------------------------------------------------
-- 3. Party Ledger (Statement of Transactions)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Party_GetLedger;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Party_GetLedger(
    IN p_company_id INT UNSIGNED,
    IN p_party_type VARCHAR(20),  -- 'Customer' or 'Supplier'
    IN p_party_id   INT UNSIGNED,
    IN p_from_date  DATE,
    IN p_to_date    DATE
)
BEGIN
    IF p_party_type = 'Customer' THEN
        -- Customer Statement: Invoices (Debit) and Receipts/Payments (Credit)
        SELECT 
            'Invoice' AS txn_type,
            id AS ref_id,
            invoice_no AS ref_no,
            invoice_date AS txn_date,
            CONCAT('Tax Invoice #', invoice_no, ' (', payment_method, ')') AS particulars,
            grand_total AS debit_amount,
            paid_amount AS credit_amount,
            balance_amount AS due_amount,
            payment_status,
            created_at
        FROM bill_sales_invoices
        WHERE company_id = p_company_id
          AND customer_id = p_party_id
          AND status = 'Posted'
          AND (p_from_date IS NULL OR invoice_date >= p_from_date)
          AND (p_to_date IS NULL OR invoice_date <= p_to_date)
        ORDER BY invoice_date ASC, id ASC;
    ELSE
        -- Supplier Statement: Purchase Bills (Credit) and Payments (Debit)
        SELECT 
            'Purchase Bill' AS txn_type,
            id AS ref_id,
            bill_no AS ref_no,
            bill_date AS txn_date,
            CONCAT('Vendor Bill #', bill_no, ' [Ref: ', COALESCE(supplier_bill_no, '-'), ']') AS particulars,
            paid_amount AS debit_amount,
            grand_total AS credit_amount,
            balance_amount AS due_amount,
            payment_status,
            created_at
        FROM bill_purchase_bills
        WHERE company_id = p_company_id
          AND supplier_id = p_party_id
          AND status = 'Posted'
          AND (p_from_date IS NULL OR bill_date >= p_from_date)
          AND (p_to_date IS NULL OR bill_date <= p_to_date)
        ORDER BY bill_date ASC, id ASC;
    END IF;
END$$
DELIMITER ;

-- -----------------------------------------------------------------------------
-- 4. Chart of Accounts Tree / List
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_ChartOfAccounts_GetAll;
DELIMITER $$
CREATE PROCEDURE sp_Bill_ChartOfAccounts_GetAll(
    IN p_company_id INT UNSIGNED
)
BEGIN
    SELECT 
        coa.id,
        coa.company_id,
        coa.account_code,
        coa.account_name,
        coa.account_type,
        coa.parent_id,
        coa.group_id,
        ag.group_name,
        ag.classification,
        coa.opening_debit,
        coa.opening_credit,
        coa.current_debit,
        coa.current_credit,
        coa.is_reconciled,
        coa.is_system,
        coa.is_active
    FROM bill_chart_of_accounts coa
    LEFT JOIN bill_account_groups ag ON coa.group_id = ag.id
    WHERE coa.company_id = p_company_id
    ORDER BY coa.account_code ASC;
END$$
DELIMITER ;

-- -----------------------------------------------------------------------------
-- 5. Journal Vouchers GetAll & Details
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Voucher_GetAll;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Voucher_GetAll(
    IN p_company_id    INT UNSIGNED,
    IN p_search        VARCHAR(100),
    IN p_voucher_type  VARCHAR(50),
    IN p_from_date     DATE,
    IN p_to_date       DATE,
    IN p_page          INT,
    IN p_page_size     INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_voucher_type IS NULL THEN SET p_voucher_type = ''; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM bill_vouchers
    WHERE company_id = p_company_id
      AND (p_voucher_type = '' OR voucher_type = p_voucher_type)
      AND (p_from_date IS NULL OR voucher_date >= p_from_date)
      AND (p_to_date IS NULL OR voucher_date <= p_to_date)
      AND (p_search = '' 
           OR voucher_no LIKE CONCAT('%', p_search, '%')
           OR narration LIKE CONCAT('%', p_search, '%'));

    -- Paginated Vouchers
    SELECT v.*,
           (SELECT COUNT(*) FROM bill_voucher_entries WHERE voucher_id = v.id) AS entries_count
    FROM bill_vouchers v
    WHERE v.company_id = p_company_id
      AND (p_voucher_type = '' OR v.voucher_type = p_voucher_type)
      AND (p_from_date IS NULL OR v.voucher_date >= p_from_date)
      AND (p_to_date IS NULL OR v.voucher_date <= p_to_date)
      AND (p_search = '' 
           OR v.voucher_no LIKE CONCAT('%', p_search, '%')
           OR v.narration LIKE CONCAT('%', p_search, '%'))
    ORDER BY v.voucher_date DESC, v.id DESC
    LIMIT p_page_size OFFSET v_offset;
END$$
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_Bill_Voucher_GetById;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Voucher_GetById(
    IN p_company_id  INT UNSIGNED,
    IN p_voucher_id  INT UNSIGNED
)
BEGIN
    -- 1. Voucher Header
    SELECT *
    FROM bill_vouchers
    WHERE id = p_voucher_id AND company_id = p_company_id;

    -- 2. Voucher Entries with Account details
    SELECT 
        ve.id,
        ve.voucher_id,
        ve.account_id,
        coa.account_code,
        coa.account_name,
        ag.group_name,
        ve.debit_amount,
        ve.credit_amount,
        ve.entry_narration
    FROM bill_voucher_entries ve
    JOIN bill_chart_of_accounts coa ON ve.account_id = coa.id
    LEFT JOIN bill_account_groups ag ON coa.group_id = ag.id
    WHERE ve.voucher_id = p_voucher_id
    ORDER BY ve.debit_amount DESC, ve.id ASC;
END$$
DELIMITER ;

-- -----------------------------------------------------------------------------
-- 6. Stock Balances & Warehouse Summary
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Stock_GetSummary;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Stock_GetSummary(
    IN p_company_id     INT UNSIGNED,
    IN p_warehouse_id   INT UNSIGNED,
    IN p_low_stock_only TINYINT(1)
)
BEGIN
    SELECT 
        p.id AS product_id,
        p.product_name,
        p.sku,
        p.barcode,
        p.hsn_sac_code AS hsn_code,
        p.base_unit AS unit,
        p.purchase_price,
        p.selling_price,
        p.mrp,
        p.min_selling_price,
        p.gst_rate,
        COALESCE(w.warehouse_name, 'All Warehouses') AS warehouse_name,
        ws.warehouse_id,
        COALESCE(ws.available_qty, 0) AS available_qty,
        COALESCE(ws.reserved_qty, 0) AS reserved_qty,
        (COALESCE(ws.available_qty, 0) * COALESCE(p.purchase_price, 0)) AS valuation_amount,
        CASE 
            WHEN COALESCE(ws.available_qty, 0) <= 5 THEN 1 
            ELSE 0 
        END AS is_low_stock
    FROM products p
    LEFT JOIN warehouse_stock ws ON p.id = ws.product_id 
        AND (p_warehouse_id = 0 OR ws.warehouse_id = p_warehouse_id)
    LEFT JOIN warehouses w ON ws.warehouse_id = w.id
    WHERE p.company_id = p_company_id
      AND p.is_active = 1
      AND (p_low_stock_only = 0 OR COALESCE(ws.available_qty, 0) <= 5)
    ORDER BY p.product_name ASC;
END$$
DELIMITER ;

-- -----------------------------------------------------------------------------
-- 7. Stock Movement Audit Ledger
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Bill_Stock_GetMovements;
DELIMITER $$
CREATE PROCEDURE sp_Bill_Stock_GetMovements(
    IN p_company_id   INT UNSIGNED,
    IN p_product_id   INT UNSIGNED,
    IN p_warehouse_id INT UNSIGNED,
    IN p_from_date    DATE,
    IN p_to_date      DATE
)
BEGIN
    SELECT 
        sl.id,
        sl.transaction_date,
        sl.warehouse_id,
        w.warehouse_name,
        sl.product_id,
        p.product_name,
        p.sku,
        sl.transaction_type,
        sl.reference_number,
        sl.in_qty,
        sl.out_qty,
        sl.balance_qty,
        sl.rate,
        sl.remarks,
        sl.created_at
    FROM stock_ledger sl
    JOIN products p ON sl.product_id = p.id
    LEFT JOIN warehouses w ON sl.warehouse_id = w.id
    WHERE sl.company_id = p_company_id
      AND (p_product_id = 0 OR sl.product_id = p_product_id)
      AND (p_warehouse_id = 0 OR sl.warehouse_id = p_warehouse_id)
      AND (p_from_date IS NULL OR sl.transaction_date >= p_from_date)
      AND (p_to_date IS NULL OR sl.transaction_date <= p_to_date)
    ORDER BY sl.transaction_date DESC, sl.id DESC
    LIMIT 200;
END$$
DELIMITER ;
