-- Migration 52: Management Map View Telemetry & Enhanced Visit Attributes
-- Updates sp_Visit_GetAll to include customer GPS and checkin GPS
-- Updates sp_FSO_GetManagerTelemetry to include GPS coords for active/absent reps

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_Visit_GetAll$$
CREATE PROCEDURE sp_Visit_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_allowed_user_ids TEXT,   -- Comma-separated subordinate/authorized user IDs
    IN p_employee_id INT UNSIGNED, -- Optional specific employee filter
    IN p_route_id INT UNSIGNED,    -- Optional route filter
    IN p_dealer_id INT UNSIGNED,   -- Optional dealer filter
    IN p_visit_customer_id INT UNSIGNED, -- Optional visit customer filter
    IN p_status VARCHAR(50),       -- Optional status filter
    IN p_from_date DATE,           -- Optional date range
    IN p_to_date DATE,             -- Optional date range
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
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
      AND (p_dealer_id = 0 OR v.dealer_id = p_dealer_id)
      AND (p_visit_customer_id = 0 OR v.visit_customer_id = p_visit_customer_id)
      AND (p_status IS NULL OR p_status = '' OR v.status = p_status)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date);

    -- Get Items with GPS coordinates and check-in details
    SELECT v.*,
           CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
           d.dealer_name,
           c.customer_name,
           vc.customer_name AS visit_customer_name,
           vc.shop_or_company_name,
           vc.latitude AS customer_latitude,
           vc.longitude AS customer_longitude,
           vc.address AS visit_customer_address,
           vc.mobile AS visit_customer_mobile,
           vr.route_name,
           vr.route_code,
           l.lead_name AS lead_first_name, '' AS lead_last_name,
           chk.checkin_lat,
           chk.checkin_lng,
           chk.checkin_address,
           chk.checkin_time,
           chk.checkout_time,
           chk.duration_minutes
    FROM visits v
    LEFT JOIN company_users e ON v.employee_id = e.id
    LEFT JOIN dealers d ON v.dealer_id = d.id
    LEFT JOIN customers c ON v.customer_id = c.id
    LEFT JOIN visit_customers vc ON v.visit_customer_id = vc.id
    LEFT JOIN visit_routes vr ON v.route_id = vr.id
    LEFT JOIN crm_leads l ON v.lead_id = l.id
    LEFT JOIN visit_checkin_checkout chk ON v.id = chk.visit_id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
      AND (p_dealer_id = 0 OR v.dealer_id = p_dealer_id)
      AND (p_visit_customer_id = 0 OR v.visit_customer_id = p_visit_customer_id)
      AND (p_status IS NULL OR p_status = '' OR v.status = p_status)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
    ORDER BY v.visit_date DESC, v.visit_time DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

DROP PROCEDURE IF EXISTS sp_FSO_GetManagerTelemetry$$
CREATE PROCEDURE sp_FSO_GetManagerTelemetry(
    IN p_company_id INT UNSIGNED,
    IN p_date DATE
)
BEGIN
    DECLARE v_date DATE;
    SET v_date = COALESCE(p_date, CURDATE());

    -- Team Attendance and active reps
    SELECT 
        u.id AS employee_id,
        TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS full_name,
        u.email,
        u.mobile,
        att.punch_in_time,
        att.punch_out_time,
        att.total_km_traveled,
        att.status AS attendance_status,
        att.punch_in_lat,
        att.punch_in_lng,
        att.punch_in_address,
        att.punch_out_lat,
        att.punch_out_lng,
        (SELECT chk.checkin_lat FROM visits v JOIN visit_checkin_checkout chk ON v.id = chk.visit_id WHERE v.employee_id = u.id AND v.visit_date = v_date ORDER BY chk.checkin_time DESC LIMIT 1) AS last_checkin_lat,
        (SELECT chk.checkin_lng FROM visits v JOIN visit_checkin_checkout chk ON v.id = chk.visit_id WHERE v.employee_id = u.id AND v.visit_date = v_date ORDER BY chk.checkin_time DESC LIMIT 1) AS last_checkin_lng,
        (SELECT chk.checkin_address FROM visits v JOIN visit_checkin_checkout chk ON v.id = chk.visit_id WHERE v.employee_id = u.id AND v.visit_date = v_date ORDER BY chk.checkin_time DESC LIMIT 1) AS last_checkin_address,
        (SELECT COUNT(*) FROM visits v WHERE v.employee_id = u.id AND v.visit_date = v_date) AS planned_visits,
        (SELECT COUNT(*) FROM visits v WHERE v.employee_id = u.id AND v.visit_date = v_date AND v.status = 'Completed') AS completed_visits,
        (SELECT COALESCE(SUM(o.total_amount), 0.00) FROM orders o WHERE o.created_by = u.id AND DATE(o.created_at) = v_date) AS booked_volume,
        (SELECT COALESCE(SUM(c.amount), 0.00) FROM field_payment_collections c WHERE c.employee_id = u.id AND DATE(c.collection_date) = v_date) AS collected_volume,
        (SELECT vc.customer_name FROM visits v 
         JOIN visit_customers vc ON v.visit_customer_id = vc.id 
         WHERE v.employee_id = u.id AND v.visit_date = v_date AND v.status = 'In Progress' LIMIT 1) AS current_active_outlet
    FROM company_users u
    LEFT JOIN fso_attendance att ON att.employee_id = u.id AND att.attendance_date = v_date
    WHERE u.company_id = p_company_id AND u.is_active = 1
    ORDER BY att.punch_in_time DESC, u.first_name ASC;
END$$

DELIMITER ;
