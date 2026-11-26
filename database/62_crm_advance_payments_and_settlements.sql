-- ============================================================================
-- Migration 62: Advance Payments, Adjustments, Settlements & Financial Closure
-- ============================================================================

DROP PROCEDURE IF EXISTS sp_AddColumnIfMissing;
DELIMITER //
CREATE PROCEDURE sp_AddColumnIfMissing(
    IN p_table VARCHAR(64),
    IN p_col   VARCHAR(64),
    IN p_def   VARCHAR(255)
)
BEGIN
    DECLARE v_cnt INT DEFAULT 0;
    SELECT COUNT(*) INTO v_cnt
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND COLUMN_NAME = p_col;

    IF v_cnt = 0 THEN
        SET @ddl = CONCAT('ALTER TABLE ', p_table, ' ADD COLUMN ', p_col, ' ', p_def);
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //
DELIMITER ;

-- 1. Extend bill_sales_invoices for Milestone/Full/Proforma, Advance Adjusted & Settlement Status
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'invoice_category', "VARCHAR(30) NOT NULL DEFAULT 'Full'");
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'milestone_label', 'VARCHAR(100) NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'advance_adjusted_amount', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'settlement_status', "VARCHAR(30) NOT NULL DEFAULT 'Pending'");
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'settled_at', 'DATETIME NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'settlement_reference', 'VARCHAR(120) NULL');

-- 2. CRM Advance Payments Table
CREATE TABLE IF NOT EXISTS crm_advance_payments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    receipt_number VARCHAR(50) NOT NULL,
    customer_id INT UNSIGNED NOT NULL,
    deal_id INT UNSIGNED NOT NULL,
    quotation_id INT UNSIGNED NULL,
    invoice_id INT UNSIGNED NULL,
    payment_date DATE NOT NULL,
    expected_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    advance_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    adjusted_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    payment_mode VARCHAR(50) NOT NULL DEFAULT 'Bank Transfer',
    transaction_reference VARCHAR(120) NULL,
    bank_details VARCHAR(255) NULL,
    payment_proof_url VARCHAR(500) NULL,
    received_by INT UNSIGNED NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    verified_by INT UNSIGNED NULL,
    verified_at DATETIME NULL,
    remarks VARCHAR(500) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cap_deal (company_id, deal_id),
    INDEX idx_cap_cust (company_id, customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Advance Adjustment Audit Table
CREATE TABLE IF NOT EXISTS crm_advance_adjustments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    advance_payment_id INT UNSIGNED NOT NULL,
    invoice_id INT UNSIGNED NOT NULL,
    deal_id INT UNSIGNED NOT NULL,
    adjusted_amount DECIMAL(14,2) NOT NULL,
    adjusted_by INT UNSIGNED NULL,
    adjusted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    remarks VARCHAR(500) NULL,
    INDEX idx_caa_adv (company_id, advance_payment_id),
    INDEX idx_caa_inv (company_id, invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Extend bill_invoice_payments for Receipts, Refunds & Reversals
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'receipt_number', 'VARCHAR(50) NULL');
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'deal_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'customer_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'bank_reference', 'VARCHAR(120) NULL');
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'payment_proof_url', 'VARCHAR(500) NULL');
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'payment_type', "VARCHAR(30) NOT NULL DEFAULT 'Payment'");
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'parent_payment_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_invoice_payments', 'authorized_by', 'INT UNSIGNED NULL');

DROP PROCEDURE IF EXISTS sp_AddColumnIfMissing;
