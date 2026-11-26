-- ============================================================================
-- Zyro CRM Migration 48: Enterprise Deals, Pipelines, CPQ & Omnichannel Engine
-- Covers: Deals, Multi-Pipelines, Custom Fields, Routing, SLA, Omnichannel, CPQ, Workflows
-- ============================================================================

-- 1. MULTI-PIPELINE & STAGES
CREATE TABLE IF NOT EXISTS crm_pipelines (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    pipeline_name       VARCHAR(100) NOT NULL,
    description         TEXT NULL,
    is_default          TINYINT(1) DEFAULT 0,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_pipe_comp (company_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_pipeline_stages (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    pipeline_id         INT UNSIGNED NOT NULL,
    stage_name          VARCHAR(100) NOT NULL,
    win_probability     INT NOT NULL DEFAULT 10,
    display_order       INT NOT NULL DEFAULT 1,
    stage_color         VARCHAR(20) DEFAULT '#2563EB',
    is_won              TINYINT(1) DEFAULT 0,
    is_lost             TINYINT(1) DEFAULT 0,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_stage_pipe (pipeline_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. ACCOUNT CONTACTS (Multiple Stakeholders per Organization)
CREATE TABLE IF NOT EXISTS crm_account_contacts (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    customer_id         INT UNSIGNED NOT NULL,
    full_name           VARCHAR(150) NOT NULL,
    email               VARCHAR(150) NULL,
    mobile              VARCHAR(20) NOT NULL,
    designation         VARCHAR(100) NULL,
    department          VARCHAR(100) NULL,
    is_primary          TINYINT(1) DEFAULT 0,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_ac_comp_cust (company_id, customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. DEALS / OPPORTUNITIES
CREATE TABLE IF NOT EXISTS crm_deals (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    deal_code           VARCHAR(50) NOT NULL,
    deal_name           VARCHAR(200) NOT NULL,
    customer_id         INT UNSIGNED NOT NULL,
    contact_id          INT UNSIGNED NULL,
    pipeline_id         INT UNSIGNED NOT NULL,
    stage_id            INT UNSIGNED NOT NULL,
    deal_value          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    win_probability     INT NOT NULL DEFAULT 10,
    weighted_value      DECIMAL(12,2) GENERATED ALWAYS AS (deal_value * (win_probability / 100.0)) STORED,
    expected_close_date DATE NOT NULL,
    deal_owner_id       INT UNSIGNED NOT NULL,
    lead_source_id      VARCHAR(50) DEFAULT 'Manual',
    status              ENUM('Open', 'Won', 'Lost', 'Abandoned') NOT NULL DEFAULT 'Open',
    loss_reason         VARCHAR(255) NULL,
    won_order_id        INT UNSIGNED NULL,
    custom_fields       JSON NULL,
    remarks             TEXT NULL,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_deal_code (company_id, deal_code),
    KEY idx_deal_comp_status (company_id, status),
    KEY idx_deal_stage (stage_id),
    KEY idx_deal_owner (deal_owner_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_deal_items (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    deal_id             INT UNSIGNED NOT NULL,
    product_id          INT UNSIGNED NULL,
    item_name           VARCHAR(200) NOT NULL,
    sku                 VARCHAR(100) NULL,
    quantity            INT NOT NULL DEFAULT 1,
    unit_price          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_percent    DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    tax_percent         DECIMAL(5,2) NOT NULL DEFAULT 18.00,
    total_amount        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    KEY idx_di_deal (deal_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_deal_stage_history (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    deal_id             INT UNSIGNED NOT NULL,
    from_stage_id       INT UNSIGNED NULL,
    to_stage_id         INT UNSIGNED NOT NULL,
    changed_by          INT UNSIGNED NOT NULL,
    remarks             VARCHAR(255) NULL,
    duration_days       INT DEFAULT 0,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_dsh_deal (deal_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. CUSTOM FIELDS & DYNAMIC FORM ENGINE
CREATE TABLE IF NOT EXISTS crm_custom_field_definitions (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    entity_type         ENUM('Lead', 'Deal', 'Account', 'Contact') NOT NULL,
    field_key           VARCHAR(50) NOT NULL,
    field_label         VARCHAR(100) NOT NULL,
    field_type          ENUM('Text', 'Number', 'Dropdown', 'MultiSelect', 'Date', 'Currency', 'Boolean') NOT NULL,
    options_json        JSON NULL,
    is_required         TINYINT(1) DEFAULT 0,
    default_value       VARCHAR(255) NULL,
    display_order       INT DEFAULT 1,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_field_key (company_id, entity_type, field_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. INTELLIGENT LEAD ROUTING & SLA ENGINE
CREATE TABLE IF NOT EXISTS crm_lead_routing_rules (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    rule_name           VARCHAR(100) NOT NULL,
    routing_type        ENUM('RoundRobin', 'Geography', 'DealValue', 'ProductCategory') NOT NULL,
    criteria_json       JSON NULL,
    assigned_user_ids   JSON NOT NULL,
    last_assigned_index INT DEFAULT 0,
    priority            INT DEFAULT 1,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_sla_policies (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    policy_name         VARCHAR(100) NOT NULL,
    target_entity       ENUM('Lead', 'Deal') NOT NULL,
    max_response_minutes INT NOT NULL DEFAULT 30,
    escalation_user_id  INT UNSIGNED NOT NULL,
    action_type         ENUM('NotifyManager', 'ReassignLead', 'SendAlertWhatsApp') NOT NULL,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. TWO-WAY OMNICHANNEL INBOX (WhatsApp, Email, Telephony)
CREATE TABLE IF NOT EXISTS crm_communications (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    lead_id             INT UNSIGNED NULL,
    deal_id             INT UNSIGNED NULL,
    customer_id         INT UNSIGNED NULL,
    channel             ENUM('WhatsApp', 'Email', 'PhoneCall', 'SMS') NOT NULL,
    direction           ENUM('Inbound', 'Outbound') NOT NULL,
    sender              VARCHAR(150) NOT NULL,
    recipient           VARCHAR(150) NOT NULL,
    subject             VARCHAR(255) NULL,
    message_body        TEXT NOT NULL,
    recording_url       VARCHAR(500) NULL,
    call_duration_secs  INT DEFAULT 0,
    status              ENUM('Delivered', 'Read', 'Failed', 'Completed', 'Missed') DEFAULT 'Delivered',
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_comm_lead (lead_id),
    KEY idx_comm_deal (deal_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. MARKETPLACE & AD INGESTION INTEGRATIONS
CREATE TABLE IF NOT EXISTS crm_webhook_integrations (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    source_name         ENUM('IndiaMART', 'TradeIndia', 'MetaAds', 'GoogleAds', 'WebsiteCustom') NOT NULL,
    webhook_token       VARCHAR(100) NOT NULL UNIQUE,
    api_key             VARCHAR(255) NULL,
    default_lead_owner_id INT UNSIGNED NULL,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. QUOTATION & CPQ (Configure, Price, Quote) ENGINE
CREATE TABLE IF NOT EXISTS crm_quotations (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    deal_id             INT UNSIGNED NOT NULL,
    customer_id         INT UNSIGNED NOT NULL,
    quote_number        VARCHAR(50) NOT NULL,
    revision_number     INT NOT NULL DEFAULT 1,
    subtotal            DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax_amount          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    grand_total         DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    status              ENUM('Draft', 'PendingApproval', 'Approved', 'Sent', 'Accepted', 'Rejected') DEFAULT 'Draft',
    terms_conditions    TEXT NULL,
    public_token        VARCHAR(64) NOT NULL UNIQUE,
    valid_until         DATE NOT NULL,
    created_by          INT UNSIGNED NOT NULL,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_quote_rev (company_id, quote_number, revision_number),
    KEY idx_quote_deal (deal_id),
    KEY idx_quote_cust (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_quotation_items (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    quotation_id        INT UNSIGNED NOT NULL,
    product_id          INT UNSIGNED NULL,
    item_name           VARCHAR(200) NOT NULL,
    sku                 VARCHAR(100) NULL,
    quantity            INT NOT NULL DEFAULT 1,
    unit_price          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_percent    DECIMAL(5,2) DEFAULT 0.00,
    tax_percent         DECIMAL(5,2) DEFAULT 18.00,
    line_total          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    KEY idx_qi_quote (quotation_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. AUTOMATED WORKFLOW ENGINE
CREATE TABLE IF NOT EXISTS crm_workflow_rules (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    workflow_name       VARCHAR(100) NOT NULL,
    trigger_event       VARCHAR(50) NOT NULL,
    conditions_json     JSON NOT NULL,
    actions_json        JSON NOT NULL,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. STORED PROCEDURE: CONVERT LEAD TO ACCOUNT, CONTACT & DEAL
DELIMITER //
DROP PROCEDURE IF EXISTS sp_CrmLead_ConvertToAccountDeal //
CREATE PROCEDURE sp_CrmLead_ConvertToAccountDeal(
    IN p_company_id         INT UNSIGNED,
    IN p_lead_id            INT UNSIGNED,
    IN p_deal_name          VARCHAR(200),
    IN p_deal_value         DECIMAL(12,2),
    IN p_expected_close     DATE,
    IN p_deal_owner_id      INT UNSIGNED,
    IN p_pipeline_id        INT UNSIGNED,
    IN p_user_id            INT UNSIGNED,
    OUT p_customer_id       INT UNSIGNED,
    OUT p_deal_id           INT UNSIGNED,
    OUT p_error             VARCHAR(255)
)
BEGIN
    DECLARE v_lead_name VARCHAR(150);
    DECLARE v_comp_name VARCHAR(150);
    DECLARE v_mobile VARCHAR(20);
    DECLARE v_email VARCHAR(200);
    DECLARE v_city VARCHAR(100);
    DECLARE v_state VARCHAR(100);
    DECLARE v_first_stage INT UNSIGNED;
    DECLARE v_init_prob INT DEFAULT 10;
    DECLARE v_deal_code VARCHAR(50);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_error = 'Failed to convert lead to account and deal.';
    END;

    SET p_error = NULL;

    SELECT lead_name, COALESCE(NULLIF(TRIM(company_name), ''), lead_name), mobile, email, city, state
    INTO v_lead_name, v_comp_name, v_mobile, v_email, v_city, v_state
    FROM crm_leads WHERE id = p_lead_id AND company_id = p_company_id;

    IF v_lead_name IS NULL THEN
        SET p_error = 'Lead not found.';
    ELSE
        START TRANSACTION;

        -- 1. Create or Find Customer Account by Company Name first, then specific company email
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
        ELSE
            UPDATE customers 
            SET contact_person = COALESCE(NULLIF(contact_person, ''), v_lead_name),
                mobile = COALESCE(NULLIF(mobile, ''), v_mobile),
                email = COALESCE(NULLIF(email, ''), v_email)
            WHERE id = p_customer_id;
        END IF;

        -- 2. Create Primary Contact
        INSERT INTO crm_account_contacts (company_id, customer_id, full_name, mobile, email, designation, is_primary)
        VALUES (p_company_id, p_customer_id, v_lead_name, v_mobile, v_email, 'Primary Contact', 1);
        SET v_contact_id = LAST_INSERT_ID();

        -- 3. Resolve First Stage
        SELECT id, win_probability INTO v_first_stage, v_init_prob
        FROM crm_pipeline_stages
        WHERE pipeline_id = p_pipeline_id
        ORDER BY display_order ASC LIMIT 1;

        -- 4. Create Deal Record
        SET v_deal_code = CONCAT('DL-', DATE_FORMAT(NOW(), '%y%m'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
        INSERT INTO crm_deals (
            company_id, deal_code, deal_name, customer_id, contact_id, pipeline_id, stage_id,
            deal_value, win_probability, expected_close_date, deal_owner_id, status
        ) VALUES (
            p_company_id, v_deal_code, p_deal_name, p_customer_id, v_contact_id, p_pipeline_id,
            v_first_stage, p_deal_value, v_init_prob, p_expected_close, p_deal_owner_id, 'Open'
        );
        SET p_deal_id = LAST_INSERT_ID();

        -- 5. Complete Lead Record
        UPDATE crm_leads SET status = 'Convert to Deal', updated_at = NOW() WHERE id = p_lead_id;

        COMMIT;
    END IF;
END //
DELIMITER ;

-- 11. SEED DEFAULT PIPELINES & STAGES (FOR COMPANY 1)
INSERT INTO crm_pipelines (id, company_id, pipeline_name, description, is_default, is_active)
VALUES 
(1, 1, 'Standard Sales Pipeline', 'Default B2B automotive parts and wholesale equipment pipeline', 1, 1),
(2, 1, 'Industrial Projects & Tenders', 'Long-cycle customized engineering, government tenders and OEM supply', 0, 1)
ON DUPLICATE KEY UPDATE pipeline_name = VALUES(pipeline_name);

INSERT INTO crm_pipeline_stages (id, company_id, pipeline_id, stage_name, win_probability, display_order, stage_color, is_won, is_lost)
VALUES
-- Pipeline 1: Standard Sales
(1, 1, 1, 'Inquiry / Discovery', 10, 1, '#3B82F6', 0, 0),
(2, 1, 1, 'Technical Qualification', 25, 2, '#6366F1', 0, 0),
(3, 1, 1, 'Quotation Sent', 50, 3, '#EC4899', 0, 0),
(4, 1, 1, 'Commercial Negotiation', 75, 4, '#F59E0B', 0, 0),
(5, 1, 1, 'Deal Won', 100, 5, '#10B981', 1, 0),
(6, 1, 1, 'Deal Lost', 0, 6, '#EF4444', 0, 1),

-- Pipeline 2: Industrial Projects & Tenders
(7, 1, 2, 'RFQ Ingestion', 10, 1, '#3B82F6', 0, 0),
(8, 1, 2, 'CAD & Drawing Review', 30, 2, '#8B5CF6', 0, 0),
(9, 1, 2, 'Tender Proposal Submitted', 60, 3, '#F59E0B', 0, 0),
(10, 1, 2, 'Final Price Negotiation', 80, 4, '#10B981', 0, 0),
(11, 1, 2, 'Contract Signed', 100, 5, '#059669', 1, 0),
(12, 1, 2, 'Lost to Competitor', 0, 6, '#DC2626', 0, 1)
ON DUPLICATE KEY UPDATE stage_name = VALUES(stage_name), win_probability = VALUES(win_probability), stage_color = VALUES(stage_color);
