-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 2 — CRM Module Stored Procedures
-- ============================================================

DELIMITER //

-- -----------------------------------------------------------------------------
-- 1. CRM Lead: Save (Insert/Update)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_Lead_Save //
CREATE PROCEDURE sp_Crm_Lead_Save(
    IN p_id                     INT UNSIGNED,
    IN p_company_id             INT UNSIGNED,
    IN p_lead_code              VARCHAR(50),
    IN p_lead_name              VARCHAR(150),
    IN p_company_name           VARCHAR(150),
    IN p_contact_person         VARCHAR(150),
    IN p_mobile                 VARCHAR(20),
    IN p_email                  VARCHAR(200),
    IN p_industry               VARCHAR(150),
    IN p_website                VARCHAR(255),
    IN p_address                TEXT,
    IN p_city                   VARCHAR(100),
    IN p_state                  VARCHAR(100),
    IN p_requirement            TEXT,
    IN p_source                 VARCHAR(50),
    IN p_status                 VARCHAR(50),
    IN p_assigned_employee_id   INT UNSIGNED,
    IN p_remarks                TEXT,
    IN p_user_id                INT UNSIGNED,
    IN p_created_at             DATETIME,
    OUT p_new_id                INT UNSIGNED,
    OUT p_error                 VARCHAR(255)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    SET p_error = NULL;
    
    -- Check uniqueness of Lead Code
    IF p_id = 0 THEN
        SELECT COUNT(*) INTO v_exists FROM crm_leads 
        WHERE company_id = p_company_id AND lead_code = p_lead_code;
        
        IF v_exists > 0 THEN
            SET p_error = 'Lead Code already exists.';
        ELSE
            INSERT INTO crm_leads (
                company_id, lead_code, lead_name, company_name, contact_person,
                mobile, email, industry, website, address, city, state, requirement, source, status,
                assigned_employee_id, remarks, created_by, updated_by, created_at
            ) VALUES (
                p_company_id, p_lead_code, p_lead_name, p_company_name, p_contact_person,
                p_mobile, p_email, p_industry, p_website, p_address, p_city, p_state, p_requirement, p_source, p_status,
                p_assigned_employee_id, p_remarks, p_user_id, p_user_id, IFNULL(p_created_at, CURRENT_TIMESTAMP)
            );
            
            SET p_new_id = LAST_INSERT_ID();
            
            -- Insert Timeline
            INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
            VALUES (p_company_id, p_new_id, 'Created', 'Lead created.', p_user_id);
            
            IF p_assigned_employee_id IS NOT NULL THEN
                INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, new_value, description, created_by)
                VALUES (p_company_id, p_new_id, 'Assigned', CAST(p_assigned_employee_id AS CHAR), 'Lead assigned upon creation.', p_user_id);
            END IF;
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_exists FROM crm_leads 
        WHERE company_id = p_company_id AND id = p_id;
        
        IF v_exists = 0 THEN
            SET p_error = 'Lead not found.';
        ELSE
            -- We update everything EXCEPT status and assignment, which have their own SPs for tracking, 
            -- or we can allow it but we need to track if it changed.
            -- For simplicity, let's allow it but not auto-log assignment/status here.
            UPDATE crm_leads SET
                lead_name = p_lead_name,
                company_name = p_company_name,
                contact_person = p_contact_person,
                mobile = p_mobile,
                email = p_email,
                industry = p_industry,
                website = p_website,
                address = p_address,
                city = p_city,
                state = p_state,
                requirement = p_requirement,
                source = p_source,
                remarks = p_remarks,
                updated_by = p_user_id,
                created_at = COALESCE(p_created_at, created_at)
            WHERE id = p_id AND company_id = p_company_id;
            
            SET p_new_id = p_id;
            
            INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
            VALUES (p_company_id, p_new_id, 'Updated', 'Lead details updated.', p_user_id);
        END IF;
    END IF;
END //

-- -----------------------------------------------------------------------------
-- 2. CRM Lead: Get By Id
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_Lead_GetById //
CREATE PROCEDURE sp_Crm_Lead_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT l.*, 
           CONCAT(cu.first_name, ' ', cu.last_name) AS assigned_employee_name,
           CONCAT(cb.first_name, ' ', cb.last_name) AS created_by_name
    FROM crm_leads l
    LEFT JOIN company_users cu ON l.assigned_employee_id = cu.id
    LEFT JOIN company_users cb ON l.created_by = cb.id
    WHERE l.id = p_id AND l.company_id = p_company_id;

    -- Return follow-ups
    SELECT f.*, CONCAT(u.first_name, ' ', u.last_name) AS created_by_name
    FROM crm_lead_followups f
    LEFT JOIN company_users u ON f.created_by = u.id
    WHERE f.lead_id = p_id AND f.company_id = p_company_id
    ORDER BY f.followup_date DESC;

    -- Return timeline
    SELECT t.*, CONCAT(u.first_name, ' ', u.last_name) AS created_by_name
    FROM crm_lead_timeline t
    LEFT JOIN company_users u ON t.created_by = u.id
    WHERE t.lead_id = p_id AND t.company_id = p_company_id
    ORDER BY t.created_at DESC;
END //

-- -----------------------------------------------------------------------------
-- 3. CRM Lead: Get All (Paged)
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_Lead_GetAll //
CREATE PROCEDURE sp_Crm_Lead_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_assigned_employee_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT,
    IN p_source VARCHAR(100),
    IN p_from_date DATETIME,
    IN p_to_date DATETIME
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    
    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_status IS NULL THEN SET p_status = ''; END IF;
    IF p_source IS NULL THEN SET p_source = ''; END IF;
    IF p_assigned_employee_id IS NULL THEN SET p_assigned_employee_id = 0; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM crm_leads
    WHERE company_id = p_company_id
      AND (p_status = '' OR status = p_status)
      AND (p_source = '' OR source = p_source)
      AND (p_from_date IS NULL OR created_at >= p_from_date)
      AND (p_to_date IS NULL OR created_at <= p_to_date)
      AND (p_assigned_employee_id = 0 OR assigned_employee_id = p_assigned_employee_id OR created_by = p_assigned_employee_id)
      AND (lead_name LIKE CONCAT('%', p_search, '%') 
           OR company_name LIKE CONCAT('%', p_search, '%') 
           OR mobile LIKE CONCAT('%', p_search, '%') 
           OR email LIKE CONCAT('%', p_search, '%')
           OR lead_code LIKE CONCAT('%', p_search, '%'));

    -- Items
    SELECT l.*, 
           CONCAT(cu.first_name, ' ', cu.last_name) AS assigned_employee_name,
           (SELECT next_followup_date FROM crm_lead_followups 
            WHERE lead_id = l.id ORDER BY followup_date DESC LIMIT 1) as next_followup_date
    FROM crm_leads l
    LEFT JOIN company_users cu ON l.assigned_employee_id = cu.id
    WHERE l.company_id = p_company_id
      AND (p_status = '' OR l.status = p_status)
      AND (p_source = '' OR l.source = p_source)
      AND (p_from_date IS NULL OR l.created_at >= p_from_date)
      AND (p_to_date IS NULL OR l.created_at <= p_to_date)
      AND (p_assigned_employee_id = 0 OR l.assigned_employee_id = p_assigned_employee_id OR l.created_by = p_assigned_employee_id)
      AND (l.lead_name LIKE CONCAT('%', p_search, '%') 
           OR l.company_name LIKE CONCAT('%', p_search, '%') 
           OR l.mobile LIKE CONCAT('%', p_search, '%') 
           OR l.email LIKE CONCAT('%', p_search, '%')
           OR l.lead_code LIKE CONCAT('%', p_search, '%'))
    ORDER BY l.created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END //

-- -----------------------------------------------------------------------------
-- 4. CRM Lead: Update Status
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_Lead_UpdateStatus //
CREATE PROCEDURE sp_Crm_Lead_UpdateStatus(
    IN p_company_id INT UNSIGNED,
    IN p_lead_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_old_status VARCHAR(50);
    SET p_error = NULL;

    SELECT status INTO v_old_status FROM crm_leads WHERE id = p_lead_id AND company_id = p_company_id;
    
    IF v_old_status IS NULL THEN
        SET p_error = 'Lead not found.';
    ELSEIF v_old_status != p_status THEN
        UPDATE crm_leads SET status = p_status, updated_by = p_user_id WHERE id = p_lead_id;
        
        INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, old_value, new_value, description, created_by)
        VALUES (p_company_id, p_lead_id, 'StatusChanged', v_old_status, p_status, CONCAT('Status changed to ', p_status), p_user_id);
    END IF;
END //

-- -----------------------------------------------------------------------------
-- 5. CRM Lead: Assign
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_Lead_Assign //
CREATE PROCEDURE sp_Crm_Lead_Assign(
    IN p_company_id INT UNSIGNED,
    IN p_lead_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_old_employee_id INT UNSIGNED;
    SET p_error = NULL;

    SELECT assigned_employee_id INTO v_old_employee_id FROM crm_leads WHERE id = p_lead_id AND company_id = p_company_id;
    
    IF v_old_employee_id IS NULL AND p_employee_id IS NOT NULL THEN
        UPDATE crm_leads SET assigned_employee_id = p_employee_id, updated_by = p_user_id WHERE id = p_lead_id;
        
        INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, old_value, new_value, description, created_by)
        VALUES (p_company_id, p_lead_id, 'Assigned', NULL, CAST(p_employee_id AS CHAR), 'Lead assigned.', p_user_id);
    ELSEIF v_old_employee_id IS NOT NULL AND v_old_employee_id != p_employee_id THEN
        UPDATE crm_leads SET assigned_employee_id = p_employee_id, updated_by = p_user_id WHERE id = p_lead_id;
        
        INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, old_value, new_value, description, created_by)
        VALUES (p_company_id, p_lead_id, 'Transferred', CAST(v_old_employee_id AS CHAR), CAST(p_employee_id AS CHAR), 'Lead transferred.', p_user_id);
    END IF;
END //

-- -----------------------------------------------------------------------------
-- 6. CRM FollowUp: Save
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_FollowUp_Save //
CREATE PROCEDURE sp_Crm_FollowUp_Save(
    IN p_company_id INT UNSIGNED,
    IN p_lead_id INT UNSIGNED,
    IN p_followup_type VARCHAR(50),
    IN p_followup_date DATETIME,
    IN p_next_followup_date DATETIME,
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    SET p_error = NULL;

    SELECT COUNT(*) INTO v_exists FROM crm_leads WHERE id = p_lead_id AND company_id = p_company_id;
    
    IF v_exists = 0 THEN
        SET p_error = 'Lead not found.';
    ELSE
        INSERT INTO crm_lead_followups (company_id, lead_id, followup_type, followup_date, next_followup_date, remarks, created_by)
        VALUES (p_company_id, p_lead_id, p_followup_type, p_followup_date, p_next_followup_date, p_remarks, p_user_id);
        
        INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
        VALUES (p_company_id, p_lead_id, 'FollowUpAdded', CONCAT(p_followup_type, ' follow-up added.'), p_user_id);
        
        -- Automatically update lead status to Follow-Up if it's currently New or Contacted
        UPDATE crm_leads 
        SET status = 'Follow-Up', updated_by = p_user_id 
        WHERE id = p_lead_id AND status IN ('New', 'Contacted');
    END IF;
END //

-- -----------------------------------------------------------------------------
-- 7. CRM Dashboard: Get Metrics
-- -----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_Crm_Dashboard_GetMetrics //
CREATE PROCEDURE sp_Crm_Dashboard_GetMetrics(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED
)
BEGIN
    -- KPIs
    SELECT 
        COUNT(*) AS TotalLeads,
        SUM(CASE WHEN status = 'New' THEN 1 ELSE 0 END) AS NewLeads,
        SUM(CASE WHEN status IN ('New', 'Contacted', 'Interested', 'Follow-Up', 'Quotation Sent') THEN 1 ELSE 0 END) AS PendingLeads,
        SUM(CASE WHEN status IN ('Convert to Deal', 'Converted') THEN 1 ELSE 0 END) AS ConvertedLeads,
        SUM(CASE WHEN status = 'Lost' THEN 1 ELSE 0 END) AS LostLeads
    FROM crm_leads
    WHERE company_id = p_company_id
      AND (p_employee_id = 0 OR assigned_employee_id = p_employee_id OR created_by = p_employee_id);

    -- Funnel
    SELECT status as label, COUNT(*) as value
    FROM crm_leads
    WHERE company_id = p_company_id
      AND (p_employee_id = 0 OR assigned_employee_id = p_employee_id OR created_by = p_employee_id)
    GROUP BY status;

    -- Source Distribution
    SELECT source as label, COUNT(*) as value
    FROM crm_leads
    WHERE company_id = p_company_id
      AND (p_employee_id = 0 OR assigned_employee_id = p_employee_id OR created_by = p_employee_id)
    GROUP BY source;
END //

DELIMITER ;
