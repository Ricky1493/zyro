USE admin_zyro;

-- =====================================================================================
-- Migration 44: Field Sales & Visit Module Expansion
-- 1. visit_routes (Route Master)
-- 2. visit_customers (Dedicated Field Outlets / Clients)
-- 3. Alter visits & beat_plans for route and visit_customer FKs
-- 4. Hierarchy resolution & Stored Procedures
-- =====================================================================================

-- ── 1. ROUTE MASTER TABLE ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_routes (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    route_code VARCHAR(50) NOT NULL,
    route_name VARCHAR(150) NOT NULL,
    description TEXT NULL,
    start_location VARCHAR(200) NULL,
    end_location VARCHAR(200) NULL,
    state_id INT UNSIGNED NULL,
    city_id INT UNSIGNED NULL,
    distance_km DECIMAL(8,2) NULL,
    estimated_duration_hours DECIMAL(4,2) NULL,
    assigned_employee_id INT UNSIGNED NULL,
    status ENUM('Active', 'Inactive') DEFAULT 'Active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED NULL,
    is_deleted TINYINT(1) DEFAULT 0,
    INDEX idx_vr_company (company_id),
    INDEX idx_vr_assigned_emp (assigned_employee_id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_employee_id) REFERENCES company_users(id) ON DELETE SET NULL,
    UNIQUE KEY uq_route_code_company (company_id, route_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. VISIT CUSTOMERS TABLE ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_customers (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    customer_code VARCHAR(50) NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    shop_or_company_name VARCHAR(255) NULL,
    customer_type VARCHAR(50) DEFAULT 'Retailer',
    mobile VARCHAR(20) NOT NULL,
    alternate_mobile VARCHAR(20) NULL,
    email VARCHAR(255) NULL,
    address TEXT NOT NULL,
    landmark VARCHAR(255) NULL,
    state_id INT UNSIGNED NULL,
    city_id INT UNSIGNED NULL,
    pincode VARCHAR(20) NULL,
    latitude DECIMAL(10,8) NULL,
    longitude DECIMAL(11,8) NULL,
    route_id INT UNSIGNED NULL,
    assigned_employee_id INT UNSIGNED NULL,
    created_by INT UNSIGNED NOT NULL,
    status VARCHAR(50) DEFAULT 'Active',
    gst_number VARCHAR(50) NULL,
    credit_limit DECIMAL(18,2) DEFAULT 0.00,
    notes TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED NULL,
    is_deleted TINYINT(1) DEFAULT 0,
    INDEX idx_vcust_company (company_id),
    INDEX idx_vcust_route (route_id),
    INDEX idx_vcust_assigned (assigned_employee_id),
    INDEX idx_vcust_created_by (created_by),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (route_id) REFERENCES visit_routes(id) ON DELETE SET NULL,
    FOREIGN KEY (assigned_employee_id) REFERENCES company_users(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES company_users(id) ON DELETE CASCADE,
    UNIQUE KEY uq_vcust_code_company (company_id, customer_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 3. ALTER VISITS & BEAT PLANS ──────────────────────────────────────────────────────
SET @exist_col := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = 'admin_zyro' AND TABLE_NAME = 'visits' AND COLUMN_NAME = 'visit_customer_id');
SET @sql := IF(@exist_col = 0, 'ALTER TABLE visits ADD COLUMN visit_customer_id INT UNSIGNED NULL AFTER customer_id, ADD COLUMN route_id INT UNSIGNED NULL AFTER visit_type;', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exist_col := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = 'admin_zyro' AND TABLE_NAME = 'beat_plans' AND COLUMN_NAME = 'route_id');
SET @sql := IF(@exist_col = 0, 'ALTER TABLE beat_plans ADD COLUMN route_id INT UNSIGNED NULL AFTER area;', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @exist_col := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = 'admin_zyro' AND TABLE_NAME = 'beat_plan_items' AND COLUMN_NAME = 'visit_customer_id');
SET @sql := IF(@exist_col = 0, 'ALTER TABLE beat_plan_items ADD COLUMN visit_customer_id INT UNSIGNED NULL AFTER customer_id;', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

DELIMITER $$

-- ── 4. STORED PROCEDURE: RECURSIVE HIERARCHY SUBORDINATES ─────────────────────────────
DROP PROCEDURE IF EXISTS sp_GetSubordinateUserIds$$
CREATE PROCEDURE sp_GetSubordinateUserIds(
    IN p_company_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    IN p_is_admin TINYINT(1)
)
BEGIN
    IF p_is_admin = 1 THEN
        SELECT u.id, u.first_name, u.last_name, u.employee_code, u.designation, u.role_id,
               r.role_name, 0 AS is_self
        FROM company_users u
        LEFT JOIN company_roles r ON u.role_id = r.id
        WHERE u.company_id = p_company_id AND u.is_active = 1
        ORDER BY u.first_name, u.last_name;
    ELSE
        WITH RECURSIVE HierarchyCTE AS (
            SELECT id, reporting_manager_id, first_name, last_name, employee_code, designation, role_id, 1 AS is_self
            FROM company_users
            WHERE company_id = p_company_id AND id = p_user_id AND is_active = 1
            
            UNION ALL
            
            SELECT u.id, u.reporting_manager_id, u.first_name, u.last_name, u.employee_code, u.designation, u.role_id, 0 AS is_self
            FROM company_users u
            INNER JOIN HierarchyCTE h ON u.reporting_manager_id = h.id
            WHERE u.company_id = p_company_id AND u.is_active = 1
        )
        SELECT h.id, h.first_name, h.last_name, h.employee_code, h.designation, h.role_id,
               r.role_name, h.is_self
        FROM HierarchyCTE h
        LEFT JOIN company_roles r ON h.role_id = r.id
        ORDER BY h.is_self DESC, h.first_name, h.last_name;
    END IF;
END$$

-- ── 5. ROUTE MASTER STORED PROCEDURES ─────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_VisitRoute_Save$$
CREATE PROCEDURE sp_VisitRoute_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_route_code VARCHAR(50),
    IN p_route_name VARCHAR(150),
    IN p_description TEXT,
    IN p_start_location VARCHAR(200),
    IN p_end_location VARCHAR(200),
    IN p_state_id INT UNSIGNED,
    IN p_city_id INT UNSIGNED,
    IN p_distance_km DECIMAL(8,2),
    IN p_estimated_duration_hours DECIMAL(4,2),
    IN p_assigned_employee_id INT UNSIGNED,
    IN p_status VARCHAR(20),
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_code VARCHAR(50);
    DECLARE v_cnt INT DEFAULT 0;
    SET p_error = NULL;

    IF p_route_code IS NULL OR TRIM(p_route_code) = '' THEN
        -- Auto-generate Route Code RT-0001
        SELECT COALESCE(MAX(id), 0) + 1 INTO v_cnt FROM visit_routes WHERE company_id = p_company_id;
        SET v_code = CONCAT('RT-', LPAD(v_cnt, 4, '0'));
    ELSE
        SET v_code = TRIM(p_route_code);
    END IF;

    -- Check unique code
    SELECT COUNT(*) INTO v_cnt FROM visit_routes 
    WHERE company_id = p_company_id AND route_code = v_code AND (p_id = 0 OR id <> p_id) AND is_deleted = 0;
    
    IF v_cnt > 0 THEN
        SET p_error = CONCAT('Route code "', v_code, '" already exists in this company.');
        SET p_new_id = 0;
    ELSEIF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO visit_routes (
            company_id, route_code, route_name, description, start_location, end_location,
            state_id, city_id, distance_km, estimated_duration_hours, assigned_employee_id,
            status, created_by, updated_by
        ) VALUES (
            p_company_id, v_code, p_route_name, p_description, p_start_location, p_end_location,
            NULLIF(p_state_id, 0), NULLIF(p_city_id, 0), p_distance_km, p_estimated_duration_hours,
            NULLIF(p_assigned_employee_id, 0), COALESCE(p_status, 'Active'), p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE visit_routes SET
            route_code = v_code,
            route_name = p_route_name,
            description = p_description,
            start_location = p_start_location,
            end_location = p_end_location,
            state_id = NULLIF(p_state_id, 0),
            city_id = NULLIF(p_city_id, 0),
            distance_km = p_distance_km,
            estimated_duration_hours = p_estimated_duration_hours,
            assigned_employee_id = NULLIF(p_assigned_employee_id, 0),
            status = COALESCE(p_status, status),
            updated_by = p_user_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    END IF;
END$$

DROP PROCEDURE IF EXISTS sp_VisitRoute_GetById$$
CREATE PROCEDURE sp_VisitRoute_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT r.*,
           CONCAT(e.first_name, ' ', e.last_name) AS assigned_employee_name,
           s.state_name,
           c.city_name,
           (SELECT COUNT(*) FROM visit_customers vc WHERE vc.route_id = r.id AND vc.is_deleted = 0) AS total_customers,
           (SELECT COUNT(*) FROM visits v WHERE v.route_id = r.id AND v.is_deleted = 0) AS total_visits
    FROM visit_routes r
    LEFT JOIN company_users e ON r.assigned_employee_id = e.id
    LEFT JOIN company_states s ON r.state_id = s.id
    LEFT JOIN company_cities c ON r.city_id = c.id
    WHERE r.id = p_id AND r.company_id = p_company_id AND r.is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS sp_VisitRoute_GetAll$$
CREATE PROCEDURE sp_VisitRoute_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(20),
    IN p_state_id INT UNSIGNED,
    IN p_city_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM visit_routes r
    WHERE r.company_id = p_company_id AND r.is_deleted = 0
      AND (p_search IS NULL OR p_search = '' OR r.route_name LIKE CONCAT('%', p_search, '%') OR r.route_code LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR r.status = p_status)
      AND (p_state_id IS NULL OR p_state_id = 0 OR r.state_id = p_state_id)
      AND (p_city_id IS NULL OR p_city_id = 0 OR r.city_id = p_city_id);

    SELECT r.*,
           CONCAT(e.first_name, ' ', e.last_name) AS assigned_employee_name,
           s.state_name,
           c.city_name,
           (SELECT COUNT(*) FROM visit_customers vc WHERE vc.route_id = r.id AND vc.is_deleted = 0) AS total_customers,
           (SELECT COUNT(*) FROM visits v WHERE v.route_id = r.id AND v.is_deleted = 0) AS total_visits
    FROM visit_routes r
    LEFT JOIN company_users e ON r.assigned_employee_id = e.id
    LEFT JOIN company_states s ON r.state_id = s.id
    LEFT JOIN company_cities c ON r.city_id = c.id
    WHERE r.company_id = p_company_id AND r.is_deleted = 0
      AND (p_search IS NULL OR p_search = '' OR r.route_name LIKE CONCAT('%', p_search, '%') OR r.route_code LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR r.status = p_status)
      AND (p_state_id IS NULL OR p_state_id = 0 OR r.state_id = p_state_id)
      AND (p_city_id IS NULL OR p_city_id = 0 OR r.city_id = p_city_id)
    ORDER BY r.route_name ASC
    LIMIT p_page_size OFFSET v_offset;
END$$

DROP PROCEDURE IF EXISTS sp_VisitRoute_Delete$$
CREATE PROCEDURE sp_VisitRoute_Delete(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED
)
BEGIN
    UPDATE visit_routes 
    SET is_deleted = 1, updated_by = p_user_id, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND company_id = p_company_id;
END$$

-- ── 6. VISIT CUSTOMER STORED PROCEDURES ───────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_VisitCustomer_Save$$
CREATE PROCEDURE sp_VisitCustomer_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_customer_code VARCHAR(50),
    IN p_customer_name VARCHAR(255),
    IN p_shop_or_company_name VARCHAR(255),
    IN p_customer_type VARCHAR(50),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_address TEXT,
    IN p_landmark VARCHAR(255),
    IN p_state_id INT UNSIGNED,
    IN p_city_id INT UNSIGNED,
    IN p_pincode VARCHAR(20),
    IN p_latitude DECIMAL(10,8),
    IN p_longitude DECIMAL(11,8),
    IN p_route_id INT UNSIGNED,
    IN p_assigned_employee_id INT UNSIGNED,
    IN p_status VARCHAR(50),
    IN p_gst_number VARCHAR(50),
    IN p_credit_limit DECIMAL(18,2),
    IN p_notes TEXT,
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_code VARCHAR(50);
    DECLARE v_cnt INT DEFAULT 0;
    SET p_error = NULL;

    IF p_customer_code IS NULL OR TRIM(p_customer_code) = '' OR p_customer_code = 'AUTO' THEN
        SELECT COALESCE(MAX(id), 0) + 1 INTO v_cnt FROM visit_customers WHERE company_id = p_company_id;
        SET v_code = CONCAT('VCUST-', LPAD(v_cnt, 5, '0'));
    ELSE
        SET v_code = TRIM(p_customer_code);
    END IF;

    -- Verify uniqueness
    SELECT COUNT(*) INTO v_cnt FROM visit_customers
    WHERE company_id = p_company_id AND customer_code = v_code AND (p_id = 0 OR id <> p_id) AND is_deleted = 0;

    IF v_cnt > 0 THEN
        SET p_error = CONCAT('Visit customer code "', v_code, '" already exists.');
        SET p_new_id = 0;
    ELSEIF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO visit_customers (
            company_id, customer_code, customer_name, shop_or_company_name, customer_type,
            mobile, alternate_mobile, email, address, landmark,
            state_id, city_id, pincode, latitude, longitude,
            route_id, assigned_employee_id, created_by, status, gst_number, credit_limit, notes,
            updated_by
        ) VALUES (
            p_company_id, v_code, p_customer_name, p_shop_or_company_name, COALESCE(p_customer_type, 'Retailer'),
            p_mobile, p_alternate_mobile, p_email, p_address, p_landmark,
            NULLIF(p_state_id, 0), NULLIF(p_city_id, 0), p_pincode, p_latitude, p_longitude,
            NULLIF(p_route_id, 0), COALESCE(NULLIF(p_assigned_employee_id, 0), p_user_id), p_user_id,
            COALESCE(p_status, 'Active'), p_gst_number, COALESCE(p_credit_limit, 0.00), p_notes,
            p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE visit_customers SET
            customer_code = v_code,
            customer_name = p_customer_name,
            shop_or_company_name = p_shop_or_company_name,
            customer_type = COALESCE(p_customer_type, customer_type),
            mobile = p_mobile,
            alternate_mobile = p_alternate_mobile,
            email = p_email,
            address = p_address,
            landmark = p_landmark,
            state_id = NULLIF(p_state_id, 0),
            city_id = NULLIF(p_city_id, 0),
            pincode = p_pincode,
            latitude = p_latitude,
            longitude = p_longitude,
            route_id = NULLIF(p_route_id, 0),
            assigned_employee_id = NULLIF(p_assigned_employee_id, 0),
            status = COALESCE(p_status, status),
            gst_number = p_gst_number,
            credit_limit = COALESCE(p_credit_limit, credit_limit),
            notes = p_notes,
            updated_by = p_user_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    END IF;
END$$

DROP PROCEDURE IF EXISTS sp_VisitCustomer_GetById$$
CREATE PROCEDURE sp_VisitCustomer_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT vc.*,
           vr.route_name,
           vr.route_code,
           CONCAT(e.first_name, ' ', e.last_name) AS assigned_employee_name,
           CONCAT(creator.first_name, ' ', creator.last_name) AS created_by_name,
           s.state_name,
           c.city_name,
           (SELECT COUNT(*) FROM visits v WHERE v.visit_customer_id = vc.id AND v.is_deleted = 0) AS total_visits_count,
           (SELECT MAX(v.visit_date) FROM visits v WHERE v.visit_customer_id = vc.id AND v.status = 'Completed' AND v.is_deleted = 0) AS last_visit_date
    FROM visit_customers vc
    LEFT JOIN visit_routes vr ON vc.route_id = vr.id
    LEFT JOIN company_users e ON vc.assigned_employee_id = e.id
    LEFT JOIN company_users creator ON vc.created_by = creator.id
    LEFT JOIN company_states s ON vc.state_id = s.id
    LEFT JOIN company_cities c ON vc.city_id = c.id
    WHERE vc.id = p_id AND vc.company_id = p_company_id AND vc.is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS sp_VisitCustomer_GetAll$$
CREATE PROCEDURE sp_VisitCustomer_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_allowed_user_ids TEXT,   -- Comma-separated authorized user IDs (from subordinate tree or NULL/empty for Admin)
    IN p_filter_employee_id INT UNSIGNED, -- Specific single employee filter (optional)
    IN p_route_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_customer_type VARCHAR(50),
    IN p_state_id INT UNSIGNED,
    IN p_city_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;

    -- Count total
    SELECT COUNT(*) AS total_count
    FROM visit_customers vc
    WHERE vc.company_id = p_company_id AND vc.is_deleted = 0
      -- Hierarchy Scoping: must be created by or assigned to an allowed user
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR 
           FIND_IN_SET(vc.created_by, p_allowed_user_ids) > 0 OR 
           FIND_IN_SET(vc.assigned_employee_id, p_allowed_user_ids) > 0)
      -- Specific employee filter (if chosen from UI dropdown)
      AND (p_filter_employee_id = 0 OR vc.assigned_employee_id = p_filter_employee_id OR vc.created_by = p_filter_employee_id)
      AND (p_route_id = 0 OR vc.route_id = p_route_id)
      AND (p_status IS NULL OR p_status = '' OR vc.status = p_status)
      AND (p_customer_type IS NULL OR p_customer_type = '' OR vc.customer_type = p_customer_type)
      AND (p_state_id = 0 OR vc.state_id = p_state_id)
      AND (p_city_id = 0 OR vc.city_id = p_city_id)
      AND (p_search IS NULL OR p_search = '' OR 
           vc.customer_name LIKE CONCAT('%', p_search, '%') OR 
           vc.shop_or_company_name LIKE CONCAT('%', p_search, '%') OR 
           vc.customer_code LIKE CONCAT('%', p_search, '%') OR
           vc.mobile LIKE CONCAT('%', p_search, '%'));

    -- Select Paginated Items
    SELECT vc.*,
           vr.route_name,
           vr.route_code,
           CONCAT(e.first_name, ' ', e.last_name) AS assigned_employee_name,
           CONCAT(creator.first_name, ' ', creator.last_name) AS created_by_name,
           s.state_name,
           c.city_name,
           (SELECT COUNT(*) FROM visits v WHERE v.visit_customer_id = vc.id AND v.is_deleted = 0) AS total_visits_count,
           (SELECT MAX(v.visit_date) FROM visits v WHERE v.visit_customer_id = vc.id AND v.status = 'Completed' AND v.is_deleted = 0) AS last_visit_date
    FROM visit_customers vc
    LEFT JOIN visit_routes vr ON vc.route_id = vr.id
    LEFT JOIN company_users e ON vc.assigned_employee_id = e.id
    LEFT JOIN company_users creator ON vc.created_by = creator.id
    LEFT JOIN company_states s ON vc.state_id = s.id
    LEFT JOIN company_cities c ON vc.city_id = c.id
    WHERE vc.company_id = p_company_id AND vc.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR 
           FIND_IN_SET(vc.created_by, p_allowed_user_ids) > 0 OR 
           FIND_IN_SET(vc.assigned_employee_id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR vc.assigned_employee_id = p_filter_employee_id OR vc.created_by = p_filter_employee_id)
      AND (p_route_id = 0 OR vc.route_id = p_route_id)
      AND (p_status IS NULL OR p_status = '' OR vc.status = p_status)
      AND (p_customer_type IS NULL OR p_customer_type = '' OR vc.customer_type = p_customer_type)
      AND (p_state_id = 0 OR vc.state_id = p_state_id)
      AND (p_city_id = 0 OR vc.city_id = p_city_id)
      AND (p_search IS NULL OR p_search = '' OR 
           vc.customer_name LIKE CONCAT('%', p_search, '%') OR 
           vc.shop_or_company_name LIKE CONCAT('%', p_search, '%') OR 
           vc.customer_code LIKE CONCAT('%', p_search, '%') OR
           vc.mobile LIKE CONCAT('%', p_search, '%'))
    ORDER BY vc.id DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

DROP PROCEDURE IF EXISTS sp_VisitCustomer_Delete$$
CREATE PROCEDURE sp_VisitCustomer_Delete(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED
)
BEGIN
    UPDATE visit_customers 
    SET is_deleted = 1, updated_by = p_user_id, updated_at = CURRENT_TIMESTAMP
    WHERE id = p_id AND company_id = p_company_id;
END$$

-- ── 7. REVAMPED DASHBOARD V2 STORED PROCEDURE ─────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_Visit_Dashboard_V2$$
CREATE PROCEDURE sp_Visit_Dashboard_V2(
    IN p_company_id INT UNSIGNED,
    IN p_allowed_user_ids TEXT,           -- Authorized IDs according to hierarchy (or NULL/empty for Admin)
    IN p_filter_employee_id INT UNSIGNED, -- Selected employee from UI filter
    IN p_route_id INT UNSIGNED,           -- Selected route from UI filter
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    -- 1. KPI Summary
    SELECT
        COUNT(*) AS total_visits,
        COUNT(CASE WHEN DATE(v.visit_date) = CURDATE() THEN 1 END) AS todays_scheduled,
        COUNT(CASE WHEN DATE(v.visit_date) = CURDATE() AND v.status = 'Completed' THEN 1 END) AS todays_completed,
        COUNT(CASE WHEN v.status = 'Completed' THEN 1 END) AS total_completed,
        COUNT(CASE WHEN v.status = 'In Progress' THEN 1 END) AS total_in_progress,
        COUNT(CASE WHEN v.status = 'Planned' THEN 1 END) AS total_planned,
        COUNT(CASE WHEN v.status = 'Missed' THEN 1 END) AS total_missed,
        COUNT(CASE WHEN v.status = 'Cancelled' THEN 1 END) AS total_cancelled,
        -- Productive visits = resulted in order
        COUNT(CASE WHEN vo.order_id IS NOT NULL THEN 1 END) AS productive_visits,
        -- Customers added in date range
        (SELECT COUNT(*) FROM visit_customers vc 
         WHERE vc.company_id = p_company_id AND vc.is_deleted = 0
           AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(vc.created_by, p_allowed_user_ids) > 0)
           AND (p_filter_employee_id = 0 OR vc.created_by = p_filter_employee_id)
           AND (p_from_date IS NULL OR DATE(vc.created_at) >= p_from_date)
           AND (p_to_date IS NULL OR DATE(vc.created_at) <= p_to_date)
        ) AS new_customers_added
    FROM visits v
    LEFT JOIN visit_outcomes vo ON v.id = vo.visit_id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR v.employee_id = p_filter_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date);

    -- 2. Daily Trend (Planned vs Completed for the range)
    SELECT
        v.visit_date,
        COUNT(*) AS total_planned,
        COUNT(CASE WHEN v.status = 'Completed' THEN 1 END) AS completed_count
    FROM visits v
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR v.employee_id = p_filter_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
    GROUP BY v.visit_date
    ORDER BY v.visit_date ASC
    LIMIT 30;

    -- 3. Route Performance
    SELECT
        COALESCE(vr.route_name, 'Unassigned Route') AS route_name,
        COUNT(*) AS total_visits,
        COUNT(CASE WHEN v.status = 'Completed' THEN 1 END) AS completed_visits
    FROM visits v
    LEFT JOIN visit_routes vr ON v.route_id = vr.id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR v.employee_id = p_filter_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
    GROUP BY vr.id, vr.route_name
    ORDER BY total_visits DESC
    LIMIT 10;

    -- 4. Outcomes Distribution
    SELECT
        COALESCE(vo.outcome, 'No Outcome Logged') AS outcome,
        COUNT(*) AS count
    FROM visits v
    LEFT JOIN visit_outcomes vo ON v.id = vo.visit_id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR v.employee_id = p_filter_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
      AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
      AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
    GROUP BY vo.outcome
    ORDER BY count DESC;

    -- 5. Recent Activity / Live Check-ins
    SELECT
        v.id AS visit_id,
        v.visit_number,
        v.visit_date,
        v.visit_time,
        v.status,
        v.purpose,
        CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
        COALESCE(vc.shop_or_company_name, vc.customer_name, d.dealer_name, 'N/A') AS target_name,
        vr.route_name,
        cc.checkin_time,
        cc.checkin_address,
        cc.checkout_time,
        cc.duration_minutes
    FROM visits v
    LEFT JOIN company_users e ON v.employee_id = e.id
    LEFT JOIN visit_customers vc ON v.visit_customer_id = vc.id
    LEFT JOIN dealers d ON v.dealer_id = d.id
    LEFT JOIN visit_routes vr ON v.route_id = vr.id
    LEFT JOIN visit_checkin_checkout cc ON v.id = cc.visit_id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR v.employee_id = p_filter_employee_id)
      AND (p_route_id = 0 OR v.route_id = p_route_id)
    ORDER BY v.visit_date DESC, v.visit_time DESC
    LIMIT 8;

    -- 6. Team Performance Leaderboard
    SELECT
        e.id AS employee_id,
        CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
        e.employee_code,
        e.designation,
        COUNT(v.id) AS total_assigned_visits,
        COUNT(CASE WHEN v.status = 'Completed' THEN 1 END) AS completed_visits,
        COUNT(CASE WHEN v.status = 'In Progress' THEN 1 END) AS in_progress_visits,
        COUNT(CASE WHEN v.status = 'Missed' THEN 1 END) AS missed_visits,
        COUNT(CASE WHEN vo.order_id IS NOT NULL THEN 1 END) AS orders_collected,
        COALESCE(AVG(cc.duration_minutes), 0) AS avg_duration_minutes
    FROM company_users e
    LEFT JOIN visits v ON e.id = v.employee_id AND v.is_deleted = 0
         AND (p_route_id = 0 OR v.route_id = p_route_id)
         AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
         AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
    LEFT JOIN visit_outcomes vo ON v.id = vo.visit_id
    LEFT JOIN visit_checkin_checkout cc ON v.id = cc.visit_id
    WHERE e.company_id = p_company_id AND e.is_active = 1
      AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(e.id, p_allowed_user_ids) > 0)
      AND (p_filter_employee_id = 0 OR e.id = p_filter_employee_id)
    GROUP BY e.id, e.first_name, e.last_name, e.employee_code, e.designation
    ORDER BY completed_visits DESC, total_assigned_visits DESC;
END$$

DELIMITER ;
