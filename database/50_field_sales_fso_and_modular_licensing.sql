USE admin_zyro;

-- =====================================================================================
-- Migration 50: Field Sales Officer (FSO) Capabilities & Modular Licensing Architecture
-- 1. Modular Licensing columns in company_modules
-- 2. FSO Daily Shift Attendance & Odometer Tracking (fso_attendance)
-- 3. Field Payment Collections & Proof (field_payment_collections)
-- 4. In-Store Audit Checklist (visit_in_store_audits)
-- 5. Field Sales Order Metadata, Discount & Approval Workflow in orders
-- 6. Customer Geo-fencing radius & Outstanding visibility
-- 7. Stored Procedures for FSO, Manager Telemetry, and EOD Reporting
-- =====================================================================================

-- ── 1. MODULAR LICENSING (company_modules) ─────────────────────────────────────────────
SET @exist_col := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = 'admin_zyro' AND TABLE_NAME = 'company_modules' AND COLUMN_NAME = 'field_sales_enabled');
SET @sql := IF(@exist_col = 0, 'ALTER TABLE company_modules ADD COLUMN field_sales_enabled TINYINT(1) DEFAULT 1 AFTER billing_enabled, ADD COLUMN inventory_enabled TINYINT(1) DEFAULT 1 AFTER field_sales_enabled;', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Ensure all existing rows have field_sales_enabled = 1, inventory_enabled = 1
UPDATE company_modules SET field_sales_enabled = 1 WHERE field_sales_enabled IS NULL;
UPDATE company_modules SET inventory_enabled = 1 WHERE inventory_enabled IS NULL;

-- ── 2. FSO SHIFT ATTENDANCE & ODOMETER (fso_attendance) ────────────────────────────────
CREATE TABLE IF NOT EXISTS fso_attendance (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    employee_id INT UNSIGNED NOT NULL,
    attendance_date DATE NOT NULL,
    
    -- Morning Punch-in
    punch_in_time DATETIME NOT NULL,
    punch_in_lat DECIMAL(10, 8) NULL,
    punch_in_lng DECIMAL(11, 8) NULL,
    punch_in_address TEXT NULL,
    start_odometer_km DECIMAL(10, 2) NULL,
    start_odometer_photo_url VARCHAR(500) NULL,
    
    -- Evening Punch-out
    punch_out_time DATETIME NULL,
    punch_out_lat DECIMAL(10, 8) NULL,
    punch_out_lng DECIMAL(11, 8) NULL,
    punch_out_address TEXT NULL,
    end_odometer_km DECIMAL(10, 2) NULL,
    end_odometer_photo_url VARCHAR(500) NULL,
    
    -- Telemetry & Allowances
    total_km_traveled DECIMAL(10, 2) NULL,
    ta_da_claim_amount DECIMAL(10, 2) DEFAULT 0.00,
    status ENUM('Active', 'Completed', 'Approved', 'Rejected') DEFAULT 'Active',
    manager_remarks TEXT NULL,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_fso_att_comp_date (company_id, attendance_date),
    INDEX idx_fso_att_emp (employee_id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES company_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 3. FIELD PAYMENT COLLECTIONS (field_payment_collections) ──────────────────────────
CREATE TABLE IF NOT EXISTS field_payment_collections (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    visit_id INT UNSIGNED NULL,
    employee_id INT UNSIGNED NOT NULL,
    customer_type VARCHAR(50) DEFAULT 'Outlet', -- 'Outlet', 'Dealer', 'Customer'
    visit_customer_id INT UNSIGNED NULL,
    dealer_id INT UNSIGNED NULL,
    customer_id INT UNSIGNED NULL,
    
    amount DECIMAL(18, 2) NOT NULL,
    payment_mode ENUM('Cash', 'Cheque', 'UPI', 'NEFT', 'Card') NOT NULL DEFAULT 'Cash',
    reference_number VARCHAR(100) NULL, -- Cheque No, UTR, UPI Txn ID
    cheque_date DATE NULL,
    bank_name VARCHAR(150) NULL,
    proof_photo_url VARCHAR(500) NULL,
    notes TEXT NULL,
    
    collection_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status ENUM('Pending', 'Verified', 'Deposited', 'Rejected') DEFAULT 'Pending',
    verified_by INT UNSIGNED NULL,
    verified_at DATETIME NULL,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    INDEX idx_fpc_comp_date (company_id, collection_date),
    INDEX idx_fpc_emp (employee_id),
    INDEX idx_fpc_visit (visit_id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES company_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 4. IN-STORE AUDIT CHECKLIST (visit_in_store_audits) ───────────────────────────────
CREATE TABLE IF NOT EXISTS visit_in_store_audits (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    visit_id INT UNSIGNED NOT NULL,
    company_id INT UNSIGNED NOT NULL,
    
    stock_check_completed TINYINT(1) DEFAULT 0,
    stock_units_observed INT DEFAULT 0,
    shelf_display_cleanliness VARCHAR(50) DEFAULT 'Good',
    competitor_brand_observed VARCHAR(150) NULL,
    competitor_price_noted DECIMAL(10, 2) NULL,
    customer_feedback TEXT NULL,
    audit_photo_url VARCHAR(500) NULL,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    INDEX idx_visa_visit (visit_id),
    INDEX idx_visa_comp (company_id),
    FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 5. FIELD SALES ORDER METADATA & APPROVALS (orders table) ──────────────────────────
SET @exist_col := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = 'admin_zyro' AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'order_source');
SET @sql := IF(@exist_col = 0, 'ALTER TABLE orders 
    ADD COLUMN order_source VARCHAR(50) DEFAULT ''WEB'' AFTER order_number,
    ADD COLUMN visit_id INT UNSIGNED NULL AFTER order_source,
    ADD COLUMN discount_percent DECIMAL(5, 2) DEFAULT 0.00 AFTER total_amount,
    ADD COLUMN discount_amount DECIMAL(18, 2) DEFAULT 0.00 AFTER discount_percent,
    ADD COLUMN requires_approval TINYINT(1) DEFAULT 0 AFTER discount_amount,
    ADD COLUMN approval_status VARCHAR(50) DEFAULT ''AutoApproved'' AFTER requires_approval,
    ADD COLUMN approved_by INT UNSIGNED NULL AFTER approval_status,
    ADD COLUMN approved_at DATETIME NULL AFTER approved_by,
    ADD COLUMN approval_notes TEXT NULL AFTER approved_at;', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ── 6. GEOFENCE RADIUS ON VISIT CUSTOMERS ──────────────────────────────────────────────
SET @exist_col := (SELECT COUNT(*) FROM information_schema.COLUMNS 
    WHERE TABLE_SCHEMA = 'admin_zyro' AND TABLE_NAME = 'visit_customers' AND COLUMN_NAME = 'geofence_radius_meters');
SET @sql := IF(@exist_col = 0, 'ALTER TABLE visit_customers 
    ADD COLUMN geofence_radius_meters INT DEFAULT 100 AFTER longitude,
    ADD COLUMN current_outstanding DECIMAL(18,2) DEFAULT 0.00 AFTER credit_limit;', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

DELIMITER $$

-- ── 7. SP: FSO SHIFT PUNCH-IN ──────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_FSO_PunchIn$$
CREATE PROCEDURE sp_FSO_PunchIn(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED,
    IN p_lat DECIMAL(10, 8),
    IN p_lng DECIMAL(11, 8),
    IN p_address TEXT,
    IN p_start_km DECIMAL(10, 2),
    IN p_start_photo_url VARCHAR(500),
    OUT p_attendance_id INT UNSIGNED,
    OUT p_err VARCHAR(255)
)
BEGIN
    DECLARE v_today DATE;
    DECLARE v_existing_id INT UNSIGNED;
    
    SET v_today = CURDATE();
    SET p_err = NULL;
    
    -- Check if already punched in today
    SELECT id INTO v_existing_id FROM fso_attendance 
    WHERE company_id = p_company_id AND employee_id = p_employee_id AND attendance_date = v_today LIMIT 1;
    
    IF v_existing_id IS NOT NULL THEN
        SET p_attendance_id = v_existing_id;
        SET p_err = 'Already punched in for today.';
    ELSE
        INSERT INTO fso_attendance (
            company_id, employee_id, attendance_date, punch_in_time, punch_in_lat, punch_in_lng, 
            punch_in_address, start_odometer_km, start_odometer_photo_url, status
        ) VALUES (
            p_company_id, p_employee_id, v_today, NOW(), p_lat, p_lng,
            p_address, p_start_km, p_start_photo_url, 'Active'
        );
        SET p_attendance_id = LAST_INSERT_ID();
    END IF;
END$$

-- ── 8. SP: FSO SHIFT PUNCH-OUT ─────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_FSO_PunchOut$$
CREATE PROCEDURE sp_FSO_PunchOut(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED,
    IN p_lat DECIMAL(10, 8),
    IN p_lng DECIMAL(11, 8),
    IN p_address TEXT,
    IN p_end_km DECIMAL(10, 2),
    IN p_end_photo_url VARCHAR(500),
    OUT p_total_km DECIMAL(10, 2),
    OUT p_err VARCHAR(255)
)
BEGIN
    DECLARE v_id INT UNSIGNED;
    DECLARE v_start_km DECIMAL(10, 2);
    
    SET p_err = NULL;
    
    SELECT id, start_odometer_km INTO v_id, v_start_km 
    FROM fso_attendance 
    WHERE company_id = p_company_id AND employee_id = p_employee_id AND attendance_date = CURDATE()
    ORDER BY id DESC LIMIT 1;
    
    IF v_id IS NULL THEN
        SET p_err = 'No active punch-in record found for today.';
    ELSE
        IF p_end_km IS NOT NULL AND v_start_km IS NOT NULL AND p_end_km >= v_start_km THEN
            SET p_total_km = p_end_km - v_start_km;
        ELSE
            SET p_total_km = 0.00;
        END IF;
        
        UPDATE fso_attendance SET
            punch_out_time = NOW(),
            punch_out_lat = p_lat,
            punch_out_lng = p_lng,
            punch_out_address = p_address,
            end_odometer_km = p_end_km,
            end_odometer_photo_url = p_end_photo_url,
            total_km_traveled = p_total_km,
            ta_da_claim_amount = p_total_km * 4.50, -- Standard ₹4.50/KM default
            status = 'Completed'
        WHERE id = v_id;
    END IF;
END$$

-- ── 9. SP: FSO TODAY ATTENDANCE ────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_FSO_GetTodayAttendance$$
CREATE PROCEDURE sp_FSO_GetTodayAttendance(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED
)
BEGIN
    SELECT * FROM fso_attendance 
    WHERE company_id = p_company_id AND employee_id = p_employee_id AND attendance_date = CURDATE()
    ORDER BY id DESC LIMIT 1;
END$$

-- ── 10. SP: RECORD FIELD PAYMENT ───────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_FieldPayment_Save$$
CREATE PROCEDURE sp_FieldPayment_Save(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED,
    IN p_visit_id INT UNSIGNED,
    IN p_customer_type VARCHAR(50),
    IN p_visit_customer_id INT UNSIGNED,
    IN p_dealer_id INT UNSIGNED,
    IN p_amount DECIMAL(18, 2),
    IN p_payment_mode VARCHAR(50),
    IN p_reference_number VARCHAR(100),
    IN p_cheque_date DATE,
    IN p_bank_name VARCHAR(150),
    IN p_proof_photo_url VARCHAR(500),
    IN p_notes TEXT,
    OUT p_collection_id INT UNSIGNED
)
BEGIN
    INSERT INTO field_payment_collections (
        company_id, visit_id, employee_id, customer_type, visit_customer_id, dealer_id,
        amount, payment_mode, reference_number, cheque_date, bank_name, proof_photo_url,
        notes, collection_date, status
    ) VALUES (
        p_company_id, NULLIF(p_visit_id, 0), p_employee_id, COALESCE(p_customer_type, 'Outlet'),
        NULLIF(p_visit_customer_id, 0), NULLIF(p_dealer_id, 0),
        p_amount, COALESCE(p_payment_mode, 'Cash'), p_reference_number, p_cheque_date,
        p_bank_name, p_proof_photo_url, p_notes, NOW(), 'Pending'
    );
    SET p_collection_id = LAST_INSERT_ID();
    
    -- Deduct from visit_customer outstanding if applicable
    IF p_visit_customer_id IS NOT NULL AND p_visit_customer_id > 0 THEN
        UPDATE visit_customers 
        SET current_outstanding = GREATEST(0.00, current_outstanding - p_amount)
        WHERE id = p_visit_customer_id AND company_id = p_company_id;
    END IF;
END$$

-- ── 11. SP: SAVE IN-STORE AUDIT ────────────────────────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_VisitAudit_Save$$
CREATE PROCEDURE sp_VisitAudit_Save(
    IN p_visit_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_stock_check_completed TINYINT(1),
    IN p_stock_units_observed INT,
    IN p_shelf_display VARCHAR(50),
    IN p_competitor_brand VARCHAR(150),
    IN p_competitor_price DECIMAL(10, 2),
    IN p_feedback TEXT,
    IN p_photo_url VARCHAR(500),
    OUT p_audit_id INT UNSIGNED
)
BEGIN
    INSERT INTO visit_in_store_audits (
        visit_id, company_id, stock_check_completed, stock_units_observed,
        shelf_display_cleanliness, competitor_brand_observed, competitor_price_noted,
        customer_feedback, audit_photo_url
    ) VALUES (
        p_visit_id, p_company_id, p_stock_check_completed, p_stock_units_observed,
        COALESCE(p_shelf_display, 'Good'), p_competitor_brand, p_competitor_price,
        p_feedback, p_photo_url
    );
    SET p_audit_id = LAST_INSERT_ID();
END$$

-- ── 12. SP: FSO END-OF-DAY (EOD) SUMMARY SCORECARD ────────────────────────────────────
DROP PROCEDURE IF EXISTS sp_FSO_GetEODSummary$$
CREATE PROCEDURE sp_FSO_GetEODSummary(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED,
    IN p_date DATE
)
BEGIN
    DECLARE v_target_date DATE;
    SET v_target_date = COALESCE(p_date, CURDATE());

    -- 1. Attendance telemetry
    SELECT * FROM fso_attendance 
    WHERE company_id = p_company_id AND employee_id = p_employee_id AND attendance_date = v_target_date
    LIMIT 1;

    -- 2. Visits scorecard
    SELECT 
        COUNT(*) AS total_planned_visits,
        SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_visits,
        SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END) AS in_progress_visits,
        SUM(CASE WHEN status = 'Missed' OR status = 'Cancelled' THEN 1 ELSE 0 END) AS missed_visits,
        SUM(CASE WHEN id IN (SELECT DISTINCT visit_id FROM orders WHERE visit_id IS NOT NULL AND company_id = p_company_id) THEN 1 ELSE 0 END) AS productive_visits
    FROM visits
    WHERE company_id = p_company_id AND employee_id = p_employee_id AND visit_date = v_target_date;

    -- 3. Orders booked
    SELECT 
        COUNT(id) AS total_orders,
        COALESCE(SUM(total_amount), 0.00) AS total_order_value,
        SUM(CASE WHEN approval_status = 'PendingApproval' THEN 1 ELSE 0 END) AS pending_approvals
    FROM orders
    WHERE company_id = p_company_id AND created_by = p_employee_id AND DATE(created_at) = v_target_date;

    -- 4. Collections
    SELECT 
        COUNT(id) AS total_collections,
        COALESCE(SUM(amount), 0.00) AS total_collection_value,
        COALESCE(SUM(CASE WHEN payment_mode = 'Cash' THEN amount ELSE 0 END), 0.00) AS cash_collected,
        COALESCE(SUM(CASE WHEN payment_mode = 'Cheque' THEN amount ELSE 0 END), 0.00) AS cheque_collected,
        COALESCE(SUM(CASE WHEN payment_mode = 'UPI' THEN amount ELSE 0 END), 0.00) AS upi_collected
    FROM field_payment_collections
    WHERE company_id = p_company_id AND employee_id = p_employee_id AND DATE(collection_date) = v_target_date;
END$$

-- ── 13. SP: SALES MANAGER LIVE GROUND TELEMETRY ───────────────────────────────────────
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
