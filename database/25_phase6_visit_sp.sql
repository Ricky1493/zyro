USE admin_zyro;

-- =====================================================================================
-- Phase 6: Field Sales & Visit Management Stored Procedures
-- =====================================================================================

-- ── 1. BEAT PLAN SAVE (CREATE / UPDATE) ──────────────────────────────────
DROP PROCEDURE IF EXISTS sp_BeatPlan_Save;
$$
CREATE PROCEDURE sp_BeatPlan_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_beat_name VARCHAR(150),
    IN p_sales_executive_id INT UNSIGNED,
    IN p_area VARCHAR(150),
    IN p_route VARCHAR(150),
    IN p_day_of_week VARCHAR(20),
    IN p_status VARCHAR(50),
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED
)
BEGIN
    IF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO beat_plans (
            company_id, beat_name, sales_executive_id, area, route, day_of_week, status, created_by, updated_by
        ) VALUES (
            p_company_id, p_beat_name, p_sales_executive_id, p_area, p_route, p_day_of_week, COALESCE(p_status, 'Active'), p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE beat_plans SET
            beat_name = p_beat_name,
            sales_executive_id = p_sales_executive_id,
            area = p_area,
            route = p_route,
            day_of_week = p_day_of_week,
            status = COALESCE(p_status, status),
            updated_by = p_user_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    END IF;
END;
$$

-- ── 2. BEAT PLAN ITEMS CLEAR ─────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_BeatPlanItems_Clear;
$$
CREATE PROCEDURE sp_BeatPlanItems_Clear(
    IN p_beat_plan_id INT UNSIGNED
)
BEGIN
    DELETE FROM beat_plan_items WHERE beat_plan_id = p_beat_plan_id;
END;
$$

-- ── 3. BEAT PLAN ITEM SAVE ───────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_BeatPlanItem_Save;
$$
CREATE PROCEDURE sp_BeatPlanItem_Save(
    IN p_beat_plan_id INT UNSIGNED,
    IN p_sequence_number INT,
    IN p_dealer_id INT UNSIGNED,
    IN p_customer_id INT UNSIGNED,
    IN p_visit_frequency VARCHAR(50)
)
BEGIN
    INSERT INTO beat_plan_items (
        beat_plan_id, sequence_number, dealer_id, customer_id, visit_frequency
    ) VALUES (
        p_beat_plan_id, p_sequence_number, NULLIF(p_dealer_id, 0), NULLIF(p_customer_id, 0), p_visit_frequency
    );
END;
$$

-- ── 4. VISIT SAVE (CREATE / UPDATE) ──────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Visit_Save;
$$
CREATE PROCEDURE sp_Visit_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED,
    IN p_visit_date DATE,
    IN p_visit_time TIME,
    IN p_visit_type VARCHAR(50),
    IN p_lead_id INT UNSIGNED,
    IN p_customer_id INT UNSIGNED,
    IN p_dealer_id INT UNSIGNED,
    IN p_purpose VARCHAR(100),
    IN p_priority VARCHAR(50),
    IN p_status VARCHAR(50),
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_visit_number VARCHAR(50)
)
BEGIN
    DECLARE v_new_number VARCHAR(50);
    
    IF p_id = 0 OR p_id IS NULL THEN
        -- Generate visit number (VST-YYYYMMDD-XXXX)
        SET v_new_number = CONCAT('VST-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
        
        INSERT INTO visits (
            company_id, visit_number, employee_id, visit_date, visit_time, 
            visit_type, lead_id, customer_id, dealer_id, 
            purpose, priority, status, remarks, created_by, updated_by
        ) VALUES (
            p_company_id, v_new_number, p_employee_id, p_visit_date, p_visit_time,
            p_visit_type, NULLIF(p_lead_id, 0), NULLIF(p_customer_id, 0), NULLIF(p_dealer_id, 0),
            p_purpose, COALESCE(p_priority, 'Medium'), COALESCE(p_status, 'Planned'), p_remarks, p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
        SET p_visit_number = v_new_number;
    ELSE
        UPDATE visits SET
            employee_id = p_employee_id,
            visit_date = p_visit_date,
            visit_time = p_visit_time,
            visit_type = p_visit_type,
            lead_id = NULLIF(p_lead_id, 0),
            customer_id = NULLIF(p_customer_id, 0),
            dealer_id = NULLIF(p_dealer_id, 0),
            purpose = p_purpose,
            priority = COALESCE(p_priority, priority),
            status = COALESCE(p_status, status),
            remarks = p_remarks,
            updated_by = p_user_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = p_id AND company_id = p_company_id;
        
        SET p_new_id = p_id;
        SELECT visit_number INTO p_visit_number FROM visits WHERE id = p_id;
    END IF;
END;
$$

-- ── 5. VISIT STATUS UPDATE (CHECK-IN, CHECK-OUT, CANCEL) ─────────────────
DROP PROCEDURE IF EXISTS sp_Visit_UpdateStatus;
$$
CREATE PROCEDURE sp_Visit_UpdateStatus(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_user_id INT UNSIGNED
)
BEGIN
    UPDATE visits SET
        status = p_status,
        updated_by = p_user_id,
        updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND company_id = p_company_id;
END;
$$

-- ── 6. VISIT CHECK-IN ────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Visit_CheckIn;
$$
CREATE PROCEDURE sp_Visit_CheckIn(
    IN p_visit_id INT UNSIGNED,
    IN p_lat DECIMAL(10, 8),
    IN p_lng DECIMAL(11, 8),
    IN p_address TEXT,
    IN p_device_info TEXT
)
BEGIN
    INSERT INTO visit_checkin_checkout (
        visit_id, checkin_time, checkin_lat, checkin_lng, checkin_address, device_info
    ) VALUES (
        p_visit_id, NOW(), p_lat, p_lng, p_address, p_device_info
    )
    ON DUPLICATE KEY UPDATE 
        checkin_time = NOW(), checkin_lat = p_lat, checkin_lng = p_lng, 
        checkin_address = p_address, device_info = p_device_info;
END;
$$

-- ── 7. VISIT CHECK-OUT ───────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Visit_CheckOut;
$$
CREATE PROCEDURE sp_Visit_CheckOut(
    IN p_visit_id INT UNSIGNED,
    IN p_lat DECIMAL(10, 8),
    IN p_lng DECIMAL(11, 8),
    IN p_address TEXT
)
BEGIN
    DECLARE v_checkin_time DATETIME;
    DECLARE v_duration INT;

    SELECT checkin_time INTO v_checkin_time FROM visit_checkin_checkout WHERE visit_id = p_visit_id;
    
    IF v_checkin_time IS NOT NULL THEN
        SET v_duration = TIMESTAMPDIFF(MINUTE, v_checkin_time, NOW());
    END IF;

    UPDATE visit_checkin_checkout SET
        checkout_time = NOW(),
        checkout_lat = p_lat,
        checkout_lng = p_lng,
        checkout_address = p_address,
        duration_minutes = v_duration
    WHERE visit_id = p_visit_id;
END;
$$

-- ── 8. VISIT NOTE SAVE ───────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_VisitNote_Save;
$$
CREATE PROCEDURE sp_VisitNote_Save(
    IN p_visit_id INT UNSIGNED,
    IN p_discussion_summary TEXT,
    IN p_requirements TEXT,
    IN p_competitor_info TEXT,
    IN p_next_action TEXT,
    IN p_follow_up_date DATE,
    IN p_remarks TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED
)
BEGIN
    -- Assume notes are 1:1 per visit for simplicity, update if exists
    DECLARE v_exists INT DEFAULT 0;
    SELECT COUNT(*) INTO v_exists FROM visit_notes WHERE visit_id = p_visit_id;
    
    IF v_exists = 0 THEN
        INSERT INTO visit_notes (
            visit_id, discussion_summary, requirements, competitor_info, next_action, follow_up_date, remarks, created_by
        ) VALUES (
            p_visit_id, p_discussion_summary, p_requirements, p_competitor_info, p_next_action, p_follow_up_date, p_remarks, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE visit_notes SET
            discussion_summary = p_discussion_summary,
            requirements = p_requirements,
            competitor_info = p_competitor_info,
            next_action = p_next_action,
            follow_up_date = p_follow_up_date,
            remarks = p_remarks
        WHERE visit_id = p_visit_id;
        
        SELECT id INTO p_new_id FROM visit_notes WHERE visit_id = p_visit_id LIMIT 1;
    END IF;
END;
$$

-- ── 9. VISIT OUTCOME SAVE ────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_VisitOutcome_Save;
$$
CREATE PROCEDURE sp_VisitOutcome_Save(
    IN p_visit_id INT UNSIGNED,
    IN p_outcome VARCHAR(100),
    IN p_order_id INT UNSIGNED,
    IN p_notes TEXT,
    OUT p_new_id INT UNSIGNED
)
BEGIN
    INSERT INTO visit_outcomes (
        visit_id, outcome, order_id, notes
    ) VALUES (
        p_visit_id, p_outcome, NULLIF(p_order_id, 0), p_notes
    )
    ON DUPLICATE KEY UPDATE
        outcome = p_outcome, order_id = NULLIF(p_order_id, 0), notes = p_notes;
        
    SELECT id INTO p_new_id FROM visit_outcomes WHERE visit_id = p_visit_id LIMIT 1;
END;
$$

-- ── 10. GET VISIT ALL (PAGINATION & FILTERS) ─────────────────────────────
DROP PROCEDURE IF EXISTS sp_Visit_GetAll;
$$
CREATE PROCEDURE sp_Visit_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED, -- Optional filter
    IN p_dealer_id INT UNSIGNED,   -- Optional filter
    IN p_customer_id INT UNSIGNED, -- Optional filter
    IN p_status VARCHAR(50),       -- Optional filter
    IN p_from_date DATE,           -- Optional filter
    IN p_to_date DATE,             -- Optional filter
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    
    -- Count Total
    SELECT COUNT(*) AS total_count
    FROM visits v
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
      AND (p_dealer_id = 0 OR v.dealer_id = p_dealer_id)
      AND (p_customer_id = 0 OR v.customer_id = p_customer_id)
      AND (p_status IS NULL OR p_status = '' OR v.status = p_status)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date);

    -- Get Items
    SELECT v.*,
           CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
           d.dealer_name,
           c.customer_name,
           l.lead_name AS lead_first_name, '' AS lead_last_name
    FROM visits v
    LEFT JOIN company_users e ON v.employee_id = e.id
    LEFT JOIN dealers d ON v.dealer_id = d.id
    LEFT JOIN customers c ON v.customer_id = c.id
    LEFT JOIN crm_leads l ON v.lead_id = l.id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
      AND (p_dealer_id = 0 OR v.dealer_id = p_dealer_id)
      AND (p_customer_id = 0 OR v.customer_id = p_customer_id)
      AND (p_status IS NULL OR p_status = '' OR v.status = p_status)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
    ORDER BY v.visit_date DESC, v.visit_time DESC
    LIMIT p_page_size OFFSET v_offset;
END;
$$

-- ── 11. GET VISIT BY ID ──────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Visit_GetById;
$$
CREATE PROCEDURE sp_Visit_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    -- 1. Visit Details
    SELECT v.*,
           CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
           d.dealer_name,
           c.customer_name,
           l.lead_name AS lead_first_name, '' AS lead_last_name
    FROM visits v
    LEFT JOIN company_users e ON v.employee_id = e.id
    LEFT JOIN dealers d ON v.dealer_id = d.id
    LEFT JOIN customers c ON v.customer_id = c.id
    LEFT JOIN crm_leads l ON v.lead_id = l.id
    WHERE v.id = p_id AND v.company_id = p_company_id AND v.is_deleted = 0;

    -- 2. Check-in/Check-out
    SELECT * FROM visit_checkin_checkout WHERE visit_id = p_id;

    -- 3. Notes
    SELECT * FROM visit_notes WHERE visit_id = p_id;

    -- 4. Photos
    SELECT * FROM visit_photos WHERE visit_id = p_id;

    -- 5. Outcomes
    SELECT vo.*, o.order_number, o.net_amount
    FROM visit_outcomes vo
    LEFT JOIN orders o ON vo.order_id = o.id
    WHERE vo.visit_id = p_id;
END;
$$
