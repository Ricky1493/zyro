-- ============================================================
-- PHASE 9: BILLING PROCEDURES & MODULE CONFIG
-- ============================================================

-- 1. Update sp_GetCompanyModules to return billing_enabled
DROP PROCEDURE IF EXISTS sp_GetCompanyModules$$
CREATE PROCEDURE sp_GetCompanyModules(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, crm_enabled, commerce_enabled, static_website_enabled,
           sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled,
           COALESCE(billing_enabled, 0) AS billing_enabled, updated_at
    FROM   company_modules
    WHERE  company_id = p_company_id
    LIMIT  1;
END$$

-- 2. Update sp_SaveCompanyModules to support p_billing_enabled
DROP PROCEDURE IF EXISTS sp_SaveCompanyModules$$
CREATE PROCEDURE sp_SaveCompanyModules(
    IN p_company_id               INT UNSIGNED,
    IN p_crm_enabled              TINYINT(1),
    IN p_commerce_enabled         TINYINT(1),
    IN p_static_website_enabled   TINYINT(1),
    IN p_sa_enquiry_enabled       TINYINT(1),
    IN p_sa_customer_login_enabled TINYINT(1),
    IN p_sa_dealer_login_enabled   TINYINT(1),
    IN p_billing_enabled          TINYINT(1)
)
BEGIN
    INSERT INTO company_modules (
        company_id, crm_enabled, commerce_enabled, static_website_enabled,
        sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled,
        billing_enabled
    )
    VALUES (
        p_company_id, p_crm_enabled, p_commerce_enabled, p_static_website_enabled,
        p_sa_enquiry_enabled, p_sa_customer_login_enabled, p_sa_dealer_login_enabled,
        COALESCE(p_billing_enabled, 0)
    )
    ON DUPLICATE KEY UPDATE
        crm_enabled               = p_crm_enabled,
        commerce_enabled          = p_commerce_enabled,
        static_website_enabled    = p_static_website_enabled,
        sa_enquiry_enabled        = p_sa_enquiry_enabled,
        sa_customer_login_enabled = p_sa_customer_login_enabled,
        sa_dealer_login_enabled   = p_sa_dealer_login_enabled,
        billing_enabled           = COALESCE(p_billing_enabled, 0);

    -- If billing was just enabled, auto-seed standard Indian Chart of Accounts if none exists
    IF p_billing_enabled = 1 THEN
        CALL sp_Bill_SeedCompanyChartOfAccounts(p_company_id);
    END IF;
END$$

-- 3. Document Sequence Generator Stored Procedure
DROP PROCEDURE IF EXISTS sp_Bill_GetNextDocNumber$$
CREATE PROCEDURE sp_Bill_GetNextDocNumber(
    IN p_company_id INT UNSIGNED,
    IN p_doc_type VARCHAR(50),
    OUT p_doc_no VARCHAR(100)
)
BEGIN
    DECLARE v_prefix VARCHAR(20);
    DECLARE v_num INT UNSIGNED;
    DECLARE v_pad INT UNSIGNED;
    DECLARE v_suffix VARCHAR(20);

    -- Ensure sequence exists
    INSERT IGNORE INTO bill_document_sequences (company_id, document_type, prefix, next_number, padding)
    VALUES (p_company_id, p_doc_type, CONCAT(p_doc_type, '-'), 1, 5);

    SELECT prefix, next_number, padding, COALESCE(suffix, '')
    INTO v_prefix, v_num, v_pad, v_suffix
    FROM bill_document_sequences
    WHERE company_id = p_company_id AND document_type = p_doc_type
    FOR UPDATE;

    SET p_doc_no = CONCAT(v_prefix, LPAD(v_num, v_pad, '0'), v_suffix);

    UPDATE bill_document_sequences
    SET next_number = next_number + 1
    WHERE company_id = p_company_id AND document_type = p_doc_type;
END$$

-- 4. Auto-Seed Standard Indian Chart of Accounts Stored Procedure
DROP PROCEDURE IF EXISTS sp_Bill_SeedCompanyChartOfAccounts$$
CREATE PROCEDURE sp_Bill_SeedCompanyChartOfAccounts(IN p_company_id INT UNSIGNED)
BEGIN
    DECLARE v_exists INT;
    DECLARE v_asset_id, v_liab_id, v_eq_id, v_rev_id, v_exp_id INT UNSIGNED;
    DECLARE v_cash_bank_id, v_ar_id, v_inv_id, v_ap_id, v_tax_id INT UNSIGNED;

    SELECT COUNT(*) INTO v_exists FROM bill_chart_of_accounts WHERE company_id = p_company_id;

    IF v_exists = 0 THEN
        -- Primary Groups
        INSERT INTO bill_account_groups (company_id, group_name, nature, is_system) VALUES
        (p_company_id, 'Current Assets', 'Asset', 1);
        SET v_asset_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, group_name, nature, is_system) VALUES
        (p_company_id, 'Current Liabilities', 'Liability', 1);
        SET v_liab_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, group_name, nature, is_system) VALUES
        (p_company_id, 'Equity & Capital', 'Equity', 1);
        SET v_eq_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, group_name, nature, is_system) VALUES
        (p_company_id, 'Operating Revenue', 'Revenue', 1);
        SET v_rev_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, group_name, nature, is_system) VALUES
        (p_company_id, 'Cost of Goods Sold & Expenses', 'Expense', 1);
        SET v_exp_id = LAST_INSERT_ID();

        -- Subgroups
        INSERT INTO bill_account_groups (company_id, parent_group_id, group_name, nature, is_system) VALUES
        (p_company_id, v_asset_id, 'Cash & Bank Accounts', 'Asset', 1);
        SET v_cash_bank_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, parent_group_id, group_name, nature, is_system) VALUES
        (p_company_id, v_asset_id, 'Accounts Receivable (Debtors)', 'Asset', 1);
        SET v_ar_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, parent_group_id, group_name, nature, is_system) VALUES
        (p_company_id, v_asset_id, 'Inventory Asset', 'Asset', 1);
        SET v_inv_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, parent_group_id, group_name, nature, is_system) VALUES
        (p_company_id, v_liab_id, 'Accounts Payable (Creditors)', 'Liability', 1);
        SET v_ap_id = LAST_INSERT_ID();

        INSERT INTO bill_account_groups (company_id, parent_group_id, group_name, nature, is_system) VALUES
        (p_company_id, v_liab_id, 'Duties & Taxes (GST)', 'Liability', 1);
        SET v_tax_id = LAST_INSERT_ID();

        -- Standard Chart of Accounts
        INSERT INTO bill_chart_of_accounts (company_id, group_id, account_code, account_name, account_type, is_system) VALUES
        (p_company_id, v_cash_bank_id, '1001', 'Cash in Hand', 'Cash', 1),
        (p_company_id, v_cash_bank_id, '1002', 'Bank Account (Main)', 'Bank', 1),
        (p_company_id, v_ar_id,        '1100', 'Trade Receivables / Customers', 'Customer', 1),
        (p_company_id, v_inv_id,       '1200', 'Stock in Hand / Inventory Control', 'General', 1),
        (p_company_id, v_tax_id,       '1301', 'Input Tax Credit - CGST', 'Tax', 1),
        (p_company_id, v_tax_id,       '1302', 'Input Tax Credit - SGST', 'Tax', 1),
        (p_company_id, v_tax_id,       '1303', 'Input Tax Credit - IGST', 'Tax', 1),
        (p_company_id, v_ap_id,        '2001', 'Trade Payables / Suppliers', 'Supplier', 1),
        (p_company_id, v_tax_id,       '2101', 'Output CGST Payable', 'Tax', 1),
        (p_company_id, v_tax_id,       '2102', 'Output SGST Payable', 'Tax', 1),
        (p_company_id, v_tax_id,       '2103', 'Output IGST Payable', 'Tax', 1),
        (p_company_id, v_eq_id,        '3001', 'Owner Capital', 'General', 1),
        (p_company_id, v_eq_id,        '3002', 'Retained Earnings', 'General', 1),
        (p_company_id, v_rev_id,       '4001', 'Sales - Retail POS', 'Revenue', 1),
        (p_company_id, v_rev_id,       '4002', 'Sales - Wholesale', 'Revenue', 1),
        (p_company_id, v_rev_id,       '4003', 'Sales Returns & Allowances', 'Revenue', 1),
        (p_company_id, v_exp_id,       '5001', 'Purchases - Trade Goods', 'Expense', 1),
        (p_company_id, v_exp_id,       '5002', 'Freight & Inward Cartage', 'Expense', 1),
        (p_company_id, v_exp_id,       '5100', 'Operating & Administrative Expenses', 'Expense', 1),
        (p_company_id, v_exp_id,       '5200', 'Discount Allowed', 'Expense', 1);

        -- Also seed default sequences if none
        INSERT IGNORE INTO bill_document_sequences (company_id, document_type, prefix, next_number, padding) VALUES
        (p_company_id, 'POS', 'POS-', 1, 5),
        (p_company_id, 'INV', 'INV-2627-', 1, 5),
        (p_company_id, 'BILL', 'BILL-', 1, 5),
        (p_company_id, 'EST', 'EST-', 1, 4),
        (p_company_id, 'CN', 'CN-', 1, 4),
        (p_company_id, 'DN', 'DN-', 1, 4),
        (p_company_id, 'JV', 'JV-', 1, 5),
        (p_company_id, 'REC', 'REC-', 1, 5),
        (p_company_id, 'PAY', 'PAY-', 1, 5);

        -- Seed standard GST tax rates if none
        INSERT IGNORE INTO bill_tax_rates (company_id, tax_name, rate_percent, cgst_rate, sgst_rate, igst_rate, cess_rate) VALUES
        (p_company_id, 'GST 0%', 0.00, 0.00, 0.00, 0.00, 0.00),
        (p_company_id, 'GST 5%', 5.00, 2.50, 2.50, 5.00, 0.00),
        (p_company_id, 'GST 12%', 12.00, 6.00, 6.00, 12.00, 0.00),
        (p_company_id, 'GST 18%', 18.00, 9.00, 9.00, 18.00, 0.00),
        (p_company_id, 'GST 28%', 28.00, 14.00, 14.00, 28.00, 0.00);

        -- Seed current FY
        INSERT IGNORE INTO bill_financial_years (company_id, fy_name, start_date, end_date, is_closed, is_active) VALUES
        (p_company_id, 'FY 2026-2027', '2026-04-01', '2027-03-31', 0, 1);
    END IF;
END$$
