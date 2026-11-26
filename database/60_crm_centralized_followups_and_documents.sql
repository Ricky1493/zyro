-- ============================================================================
-- Migration 60: Centralized Multi-Entity Follow-Ups & Document Management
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

-- 1. Extend crm_lead_followups for multi-entity centralized Follow-ups
CALL sp_AddColumnIfMissing('crm_lead_followups', 'followup_number', 'VARCHAR(50) NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'entity_type', "VARCHAR(30) NOT NULL DEFAULT 'Lead'");
CALL sp_AddColumnIfMissing('crm_lead_followups', 'entity_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'customer_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'assigned_employee_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'purpose', 'VARCHAR(150) NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'expected_outcome', 'VARCHAR(255) NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'customer_response', 'VARCHAR(100) NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'discussion_summary', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'interest_level', 'VARCHAR(50) NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'agreed_next_action', 'VARCHAR(255) NULL');
CALL sp_AddColumnIfMissing('crm_lead_followups', 'status', "VARCHAR(30) NOT NULL DEFAULT 'Scheduled'");

UPDATE crm_lead_followups
SET entity_id = lead_id,
    followup_number = CONCAT('FU-', LPAD(id, 5, '0'))
WHERE entity_id IS NULL AND lead_id IS NOT NULL;

-- 2. Centralized Multi-Entity Documents Table
CREATE TABLE IF NOT EXISTS crm_documents (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    document_number VARCHAR(50) NOT NULL,
    entity_type VARCHAR(30) NOT NULL DEFAULT 'Lead',
    entity_id INT UNSIGNED NOT NULL,
    customer_id INT UNSIGNED NULL,
    document_name VARCHAR(255) NOT NULL,
    category VARCHAR(80) NOT NULL DEFAULT 'Other Supporting Documents',
    file_url VARCHAR(500) NULL,
    file_type VARCHAR(50) NULL,
    file_size INT UNSIGNED NOT NULL DEFAULT 0,
    document_status VARCHAR(30) NOT NULL DEFAULT 'Received',
    expiry_date DATE NULL,
    version INT NOT NULL DEFAULT 1,
    parent_document_id INT UNSIGNED NULL,
    remarks VARCHAR(500) NULL,
    uploaded_by INT UNSIGNED NULL,
    uploaded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cdoc_entity (company_id, entity_type, entity_id),
    INDEX idx_cdoc_cust (company_id, customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Document Review History Table
CREATE TABLE IF NOT EXISTS crm_document_reviews (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    document_id INT UNSIGNED NOT NULL,
    review_status VARCHAR(30) NOT NULL,
    review_remarks VARCHAR(500) NULL,
    reviewed_by INT UNSIGNED NULL,
    reviewed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cdocr_doc (company_id, document_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

DROP PROCEDURE IF EXISTS sp_AddColumnIfMissing;
