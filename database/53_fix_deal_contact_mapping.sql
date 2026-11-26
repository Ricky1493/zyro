-- 1. Insert Customer Capital account if not exists
INSERT INTO customers (
    company_id, customer_code, customer_name, contact_person, mobile, email, status, source, created_at
)
SELECT 1, 'ACC-00001', 'Customer Capital', 'Rajiv Sharma', '9876543210', 'rajiv@customercapital.com', 'Active', 'Manual', NOW()
WHERE NOT EXISTS (
    SELECT 1 FROM customers WHERE company_id = 1 AND LOWER(TRIM(customer_name)) = 'customer capital'
);
$$

-- 2. Link Rajiv Sharma contact to Customer Capital
UPDATE crm_account_contacts
SET customer_id = (SELECT id FROM customers WHERE company_id = 1 AND LOWER(TRIM(customer_name)) = 'customer capital' LIMIT 1)
WHERE id = 1 OR full_name LIKE '%Rajiv%' OR full_name LIKE '%Rajeev%';
$$

-- 3. Link Deal 1 to Customer Capital and Contact 1
UPDATE crm_deals
SET customer_id = (SELECT id FROM customers WHERE company_id = 1 AND LOWER(TRIM(customer_name)) = 'customer capital' LIMIT 1),
    contact_id = 1
WHERE id = 1 AND company_id = 1;
$$

-- 4. Link Quotations for Deal 1 to Customer Capital
UPDATE crm_quotations
SET customer_id = (SELECT id FROM customers WHERE company_id = 1 AND LOWER(TRIM(customer_name)) = 'customer capital' LIMIT 1),
    lead_id = 1
WHERE deal_id = 1 AND company_id = 1;
$$

-- 5. Drop previous SP
DROP PROCEDURE IF EXISTS sp_CrmLead_ConvertToAccountDeal;
$$

-- 6. Create updated SP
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
    DECLARE v_first_stage INT UNSIGNED;
    DECLARE v_init_prob INT DEFAULT 10;
    DECLARE v_deal_code VARCHAR(50);
    DECLARE v_contact_id INT UNSIGNED;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_error = 'Failed to convert lead to account and deal.';
    END;

    SET p_error = NULL;

    SELECT lead_name, COALESCE(NULLIF(TRIM(company_name), ''), lead_name), mobile, email
    INTO v_lead_name, v_comp_name, v_mobile, v_email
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
END;
$$
