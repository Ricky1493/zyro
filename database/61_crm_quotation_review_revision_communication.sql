-- ============================================================================
-- Migration 61: Quotation Review, Approval, Revision Locking & Communications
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

-- 1. Extend crm_quotations with Commercial Terms, Charges, Revision & Lock fields
CALL sp_AddColumnIfMissing('crm_quotations', 'quote_date', 'DATE NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'currency', "VARCHAR(10) NOT NULL DEFAULT 'INR'");
CALL sp_AddColumnIfMissing('crm_quotations', 'payment_terms', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'delivery_terms', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'warranty_terms', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'billing_address', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'shipping_address', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'additional_discount', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');
CALL sp_AddColumnIfMissing('crm_quotations', 'shipping_charges', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');
CALL sp_AddColumnIfMissing('crm_quotations', 'other_charges', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');
CALL sp_AddColumnIfMissing('crm_quotations', 'revision_reason', 'VARCHAR(255) NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'parent_quote_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'is_locked', 'TINYINT(1) NOT NULL DEFAULT 0');
CALL sp_AddColumnIfMissing('crm_quotations', 'accepted_at', 'DATETIME NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'accepted_by_name', 'VARCHAR(150) NULL');
CALL sp_AddColumnIfMissing('crm_quotations', 'accepted_ip', 'VARCHAR(64) NULL');

-- Ensure status supports all Lead-to-Cash statuses
ALTER TABLE crm_quotations MODIFY COLUMN status VARCHAR(40) NOT NULL DEFAULT 'Draft';

-- 2. Extend crm_quotation_items
CALL sp_AddColumnIfMissing('crm_quotation_items', 'description', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_quotation_items', 'unit', "VARCHAR(30) NULL DEFAULT 'Nos'");
CALL sp_AddColumnIfMissing('crm_quotation_items', 'tax_amount', 'DECIMAL(14,2) NOT NULL DEFAULT 0.00');

-- 3. Quotation Reviews Table
CREATE TABLE IF NOT EXISTS crm_quotation_reviews (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    quotation_id INT UNSIGNED NOT NULL,
    reviewer_id INT UNSIGNED NULL,
    reviewer_name VARCHAR(150) NULL,
    review_status VARCHAR(40) NOT NULL,
    comments TEXT NULL,
    reviewed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cqr_quote (company_id, quotation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Quotation Approvals Table
CREATE TABLE IF NOT EXISTS crm_quotation_approvals (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    quotation_id INT UNSIGNED NOT NULL,
    approver_id INT UNSIGNED NULL,
    approver_name VARCHAR(150) NULL,
    approval_status VARCHAR(40) NOT NULL,
    comments TEXT NULL,
    approved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cqa_quote (company_id, quotation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Quotation Communication History Table
CREATE TABLE IF NOT EXISTS crm_quotation_communications (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    quotation_id INT UNSIGNED NOT NULL,
    channel VARCHAR(30) NOT NULL DEFAULT 'Email',
    recipient VARCHAR(200) NULL,
    subject VARCHAR(255) NULL,
    message_summary TEXT NULL,
    customer_response VARCHAR(100) NULL,
    negotiation_remarks TEXT NULL,
    next_followup_date DATETIME NULL,
    sent_by INT UNSIGNED NULL,
    sent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cqc_quote (company_id, quotation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP PROCEDURE IF EXISTS sp_AddColumnIfMissing;
