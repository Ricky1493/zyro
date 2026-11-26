-- ============================================================================
-- Migration 57: Deal-Linked Invoices, Partial/Credit Settlement & Accounts Validation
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

-- 1. Customer Credit Limit tracking
CALL sp_AddColumnIfMissing('customers', 'credit_limit', 'DECIMAL(14,2) NOT NULL DEFAULT 100000.00');
CALL sp_AddColumnIfMissing('customers', 'credit_used', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');

-- 2. Deal, Quote, Rep, Payment & Accounts Validation columns on bill_sales_invoices
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'deal_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'quote_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'assigned_to', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'transaction_number', 'VARCHAR(120) NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'public_token', 'VARCHAR(64) NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'credit_limit_used', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'validation_status', "VARCHAR(30) NOT NULL DEFAULT 'Pending Verification'");
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'validated_by', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'validated_at', 'DATETIME NULL');
CALL sp_AddColumnIfMissing('bill_sales_invoices', 'validation_remarks', 'VARCHAR(500) NULL');

-- Backfill public_token for existing invoices that lack one
UPDATE bill_sales_invoices
SET public_token = REPLACE(UUID(), '-', '')
WHERE public_token IS NULL OR public_token = '';

-- 3. Payment Settlement & Client Payment Audit Table
CREATE TABLE IF NOT EXISTS bill_invoice_payments (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    invoice_id INT UNSIGNED NOT NULL,
    amount DECIMAL(14,2) NOT NULL,
    payment_mode VARCHAR(50) NOT NULL,
    transaction_number VARCHAR(120) NULL,
    used_credit_limit TINYINT(1) NOT NULL DEFAULT 0,
    submitted_by_type VARCHAR(20) NOT NULL DEFAULT 'CRM',
    submitted_by_id INT UNSIGNED NULL,
    validation_status VARCHAR(30) NOT NULL DEFAULT 'Pending Verification',
    validated_by INT UNSIGNED NULL,
    validated_at DATETIME NULL,
    remarks VARCHAR(500) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_bip_comp_inv (company_id, invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP PROCEDURE IF EXISTS sp_AddColumnIfMissing;
