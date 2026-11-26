-- ============================================================================
-- Migration 59: Lead Qualification, Conversion History & Deal Products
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

-- 1. Lead Qualification & Conversion Tracking Columns
CALL sp_AddColumnIfMissing('crm_leads', 'budget_amount', 'DECIMAL(14,2) NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'purchase_timeline', 'VARCHAR(100) NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'decision_maker_name', 'VARCHAR(150) NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'decision_maker_role', 'VARCHAR(100) NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'product_interests', 'TEXT NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'converted_account_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'converted_contact_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'converted_deal_id', 'INT UNSIGNED NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'converted_at', 'DATETIME NULL');
CALL sp_AddColumnIfMissing('crm_leads', 'converted_by', 'INT UNSIGNED NULL');

-- 2. Lead Conversion History Table
CREATE TABLE IF NOT EXISTS crm_lead_conversion_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    lead_id INT UNSIGNED NOT NULL,
    customer_id INT UNSIGNED NOT NULL,
    contact_id INT UNSIGNED NULL,
    deal_id INT UNSIGNED NOT NULL,
    account_action VARCHAR(20) NOT NULL DEFAULT 'Created',
    contact_action VARCHAR(20) NOT NULL DEFAULT 'Created',
    converted_by INT UNSIGNED NULL,
    converted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notes VARCHAR(500) NULL,
    INDEX idx_clch_comp_lead (company_id, lead_id),
    INDEX idx_clch_comp_cust (company_id, customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Deal Expected Products Table
CREATE TABLE IF NOT EXISTS crm_deal_products (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    deal_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NULL,
    item_name VARCHAR(200) NOT NULL,
    sku VARCHAR(100) NULL,
    expected_quantity DECIMAL(12,2) NOT NULL DEFAULT 1.00,
    unit VARCHAR(30) NULL DEFAULT 'Nos',
    target_price DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    notes VARCHAR(500) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_cdp_comp_deal (company_id, deal_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Upgrade Convert Lead to Account, Contact & Deal SP (supports Create vs Link + Duplicate Guard)
DELIMITER //
DROP PROCEDURE IF EXISTS sp_CrmLead_ConvertToAccountDeal //
CREATE PROCEDURE sp_CrmLead_ConvertToAccountDeal(
    IN p_company_id           INT UNSIGNED,
    IN p_lead_id              INT UNSIGNED,
    IN p_deal_name            VARCHAR(200),
    IN p_deal_value           DECIMAL(12,2),
    IN p_expected_close       DATE,
    IN p_deal_owner_id        INT UNSIGNED,
    IN p_pipeline_id          INT UNSIGNED,
    IN p_user_id              INT UNSIGNED,
    IN p_existing_customer_id INT UNSIGNED,
    IN p_existing_contact_id  INT UNSIGNED,
    OUT p_customer_id         INT UNSIGNED,
    OUT p_deal_id             INT UNSIGNED,
    OUT p_error               VARCHAR(255)
)
BEGIN
    DECLARE v_lead_name VARCHAR(150);
    DECLARE v_comp_name VARCHAR(150);
    DECLARE v_mobile VARCHAR(20);
    DECLARE v_email VARCHAR(200);
    DECLARE v_designation VARCHAR(150);
    DECLARE v_status VARCHAR(50);
    DECLARE v_existing_deal_id INT UNSIGNED;
    DECLARE v_contact_id INT UNSIGNED;
    DECLARE v_first_stage INT UNSIGNED;
    DECLARE v_init_prob INT DEFAULT 10;
    DECLARE v_deal_code VARCHAR(50);
    DECLARE v_acc_action VARCHAR(20) DEFAULT 'Created';
    DECLARE v_con_action VARCHAR(20) DEFAULT 'Created';

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_error = 'Failed to convert lead to account and deal.';
    END;

    SET p_error = NULL;
    SET p_customer_id = NULL;
    SET p_deal_id = NULL;

    SELECT lead_name, COALESCE(NULLIF(TRIM(company_name), ''), lead_name), mobile, email, designation, status, converted_deal_id
    INTO v_lead_name, v_comp_name, v_mobile, v_email, v_designation, v_status, v_existing_deal_id
    FROM crm_leads WHERE id = p_lead_id AND company_id = p_company_id LIMIT 1;

    IF v_lead_name IS NULL THEN
        SET p_error = 'Lead not found.';
    ELSEIF v_existing_deal_id IS NOT NULL OR v_status IN ('Converted', 'Convert to Deal') THEN
        SET p_error = 'This lead has already been converted. Duplicate conversion is not allowed.';
    ELSE
        START TRANSACTION;

        -- 1. Account (Customer): Link Existing or Create/Find
        IF p_existing_customer_id IS NOT NULL AND p_existing_customer_id > 0 THEN
            SELECT id INTO p_customer_id FROM customers WHERE id = p_existing_customer_id AND company_id = p_company_id LIMIT 1;
            IF p_customer_id IS NOT NULL THEN
                SET v_acc_action = 'Linked';
            END IF;
        END IF;

        IF p_customer_id IS NULL THEN
            SELECT id INTO p_customer_id FROM customers
            WHERE company_id = p_company_id
              AND (
                (v_comp_name IS NOT NULL AND TRIM(v_comp_name) != '' AND LOWER(TRIM(customer_name)) = LOWER(TRIM(v_comp_name)))
                OR (v_email IS NOT NULL AND TRIM(v_email) != '' AND LOWER(TRIM(email)) = LOWER(TRIM(v_email)))
              )
            LIMIT 1;

            IF p_customer_id IS NULL THEN
                INSERT INTO customers (
                    company_id, customer_code, customer_name, contact_person, mobile, email, status, source, created_at
                ) VALUES (
                    p_company_id, CONCAT('ACC-', LPAD(p_lead_id, 5, '0')), v_comp_name, v_lead_name, v_mobile, v_email, 'Active', 'Manual', NOW()
                );
                SET p_customer_id = LAST_INSERT_ID();
                SET v_acc_action = 'Created';
            ELSE
                SET v_acc_action = 'Linked';
            END IF;
        END IF;

        -- 2. Contact: Link Existing or Create
        IF p_existing_contact_id IS NOT NULL AND p_existing_contact_id > 0 THEN
            SELECT id INTO v_contact_id FROM crm_account_contacts WHERE id = p_existing_contact_id AND company_id = p_company_id LIMIT 1;
            IF v_contact_id IS NOT NULL THEN
                SET v_con_action = 'Linked';
            END IF;
        END IF;

        IF v_contact_id IS NULL THEN
            INSERT INTO crm_account_contacts (company_id, customer_id, full_name, mobile, email, designation, is_primary)
            VALUES (p_company_id, p_customer_id, v_lead_name, COALESCE(v_mobile, ''), v_email, COALESCE(NULLIF(v_designation, ''), 'Primary Contact'), 1);
            SET v_contact_id = LAST_INSERT_ID();
            SET v_con_action = 'Created';
        END IF;

        -- 3. Resolve First Stage
        SELECT id, win_probability INTO v_first_stage, v_init_prob
        FROM crm_pipeline_stages
        WHERE pipeline_id = p_pipeline_id
        ORDER BY display_order ASC LIMIT 1;

        -- 4. Create Deal Record
        SET v_deal_code = CONCAT('DL-', DATE_FORMAT(NOW(), '%y%m'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
        INSERT INTO crm_deals (
            company_id, deal_code, deal_name, customer_id, contact_id, pipeline_id, stage_id,
            deal_value, win_probability, expected_close_date, deal_owner_id, lead_source_id, status
        ) VALUES (
            p_company_id, v_deal_code, p_deal_name, p_customer_id, v_contact_id, p_pipeline_id,
            v_first_stage, p_deal_value, v_init_prob, p_expected_close, p_deal_owner_id, CAST(p_lead_id AS CHAR), 'Open'
        );
        SET p_deal_id = LAST_INSERT_ID();

        -- 5. Update Lead Record
        UPDATE crm_leads
        SET status = 'Converted',
            converted_account_id = p_customer_id,
            converted_contact_id = v_contact_id,
            converted_deal_id = p_deal_id,
            converted_at = NOW(),
            converted_by = p_user_id,
            updated_at = NOW(),
            updated_by = p_user_id
        WHERE id = p_lead_id AND company_id = p_company_id;

        -- 6. Log Conversion History & Timeline
        INSERT INTO crm_lead_conversion_history (
            company_id, lead_id, customer_id, contact_id, deal_id, account_action, contact_action, converted_by, converted_at, notes
        ) VALUES (
            p_company_id, p_lead_id, p_customer_id, v_contact_id, p_deal_id, v_acc_action, v_con_action, p_user_id, NOW(),
            CONCAT('Converted lead to Deal ', v_deal_code)
        );

        INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, old_value, new_value, description, created_by)
        VALUES (p_company_id, p_lead_id, 'Converted', v_status, 'Converted', CONCAT('Lead converted to Deal ', v_deal_code, ' (Account ', v_acc_action, ', Contact ', v_con_action, ').'), p_user_id);

        COMMIT;
    END IF;
END //
DELIMITER ;

DROP PROCEDURE IF EXISTS sp_AddColumnIfMissing;
