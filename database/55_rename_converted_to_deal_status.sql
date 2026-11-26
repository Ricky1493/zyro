-- Rename Lead status 'Converted' to 'Convert to Deal' and update stored procedures

UPDATE crm_leads
SET status = 'Convert to Deal'
WHERE status = 'Converted';

DROP PROCEDURE IF EXISTS sp_CrmLead_ConvertToAccountDeal;
DELIMITER //
CREATE PROCEDURE sp_CrmLead_ConvertToAccountDeal(
    IN p_company_id INT,
    IN p_lead_id INT,
    IN p_deal_name VARCHAR(255),
    IN p_deal_value DECIMAL(18,2),
    IN p_expected_close DATE,
    IN p_deal_owner_id INT,
    IN p_pipeline_id INT,
    IN p_user_id INT,
    OUT p_customer_id INT,
    OUT p_deal_id INT,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_lead_name VARCHAR(200);
    DECLARE v_comp_name VARCHAR(200);
    DECLARE v_mobile VARCHAR(30);
    DECLARE v_email VARCHAR(200);
    DECLARE v_address TEXT;
    DECLARE v_city VARCHAR(100);
    DECLARE v_state VARCHAR(100);
    DECLARE v_designation VARCHAR(100);
    DECLARE v_stage_id INT;
    DECLARE v_win_prob DECIMAL(5,2);
    DECLARE v_cust_code VARCHAR(50);
    DECLARE v_deal_code VARCHAR(50);
    DECLARE v_existing_cust_id INT;
    DECLARE v_contact_id INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        GET DIAGNOSTICS CONDITION 1 p_error = MESSAGE_TEXT;
    END;

    START TRANSACTION;

    SELECT lead_name, company_name, mobile, email, address, city, state, designation
    INTO v_lead_name, v_comp_name, v_mobile, v_email, v_address, v_city, v_state, v_designation
    FROM crm_leads
    WHERE id = p_lead_id AND company_id = p_company_id
    LIMIT 1;

    IF v_lead_name IS NULL THEN
        SET p_error = 'Lead not found';
        ROLLBACK;
    ELSE
        SELECT id INTO v_existing_cust_id
        FROM customers
        WHERE company_id = p_company_id AND (mobile = v_mobile OR (email IS NOT NULL AND email != '' AND email = v_email))
        LIMIT 1;

        IF v_existing_cust_id IS NOT NULL THEN
            SET p_customer_id = v_existing_cust_id;
        ELSE
            SET v_cust_code = CONCAT('ACC-', LPAD(p_lead_id, 5, '0'));
            INSERT INTO customers (company_id, customer_code, customer_name, mobile, email, address, city, state, customer_type, is_active, created_at)
            VALUES (p_company_id, v_cust_code, COALESCE(NULLIF(v_comp_name, ''), v_lead_name), v_mobile, v_email, v_address, v_city, v_state, 'B2B', 1, NOW());
            SET p_customer_id = LAST_INSERT_ID();
        END IF;

        SELECT id INTO v_contact_id
        FROM crm_contacts
        WHERE company_id = p_company_id AND customer_id = p_customer_id AND mobile = v_mobile
        LIMIT 1;

        IF v_contact_id IS NULL THEN
            INSERT INTO crm_contacts (company_id, customer_id, full_name, designation, mobile, email, is_primary, created_at)
            VALUES (p_company_id, p_customer_id, v_lead_name, v_designation, v_mobile, v_email, 1, NOW());
            SET v_contact_id = LAST_INSERT_ID();
        END IF;

        SELECT id, win_probability INTO v_stage_id, v_win_prob
        FROM crm_pipeline_stages
        WHERE company_id = p_company_id AND pipeline_id = p_pipeline_id AND is_won = 0 AND is_lost = 0
        ORDER BY display_order ASC
        LIMIT 1;

        SET v_deal_code = CONCAT('DL-', DATE_FORMAT(NOW(), '%y%m'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));

        INSERT INTO crm_deals (
            company_id, deal_code, deal_name, customer_id, contact_id,
            pipeline_id, stage_id, deal_value, win_probability,
            expected_close_date, deal_owner_id, status, created_by, created_at, updated_at
        ) VALUES (
            p_company_id, v_deal_code, COALESCE(NULLIF(p_deal_name, ''), CONCAT(COALESCE(NULLIF(v_comp_name, ''), v_lead_name), ' - Deal')),
            p_customer_id, v_contact_id, p_pipeline_id, v_stage_id, p_deal_value, COALESCE(v_win_prob, 10),
            p_expected_close, p_deal_owner_id, 'Open', p_user_id, NOW(), NOW()
        );
        SET p_deal_id = LAST_INSERT_ID();

        INSERT INTO crm_deal_stage_history (company_id, deal_id, from_stage_id, to_stage_id, changed_by, remarks, changed_at)
        VALUES (p_company_id, p_deal_id, NULL, v_stage_id, p_user_id, 'Deal converted from Lead', NOW());

        UPDATE crm_leads SET status = 'Convert to Deal', updated_at = NOW() WHERE id = p_lead_id;

        INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, old_value, new_value, description, created_by, created_at)
        VALUES (p_company_id, p_lead_id, 'Converted', NULL, CONCAT('Deal #', p_deal_id), CONCAT('Lead converted to Customer Account #', p_customer_id, ' & Deal #', p_deal_id), p_user_id, NOW());

        COMMIT;
    END IF;
END //
DELIMITER ;
