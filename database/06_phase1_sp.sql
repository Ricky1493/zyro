-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 1 — Company Admin Foundation
-- Stored Procedures: Auth + Dashboard + Employee + Role + Permission + Settings + Audit
-- ============================================================

DELIMITER $$

-- ============================================================
-- 1. AUTH — Company Admin Login
-- ============================================================
DROP PROCEDURE IF EXISTS sp_CompanyAdmin_Login$$
CREATE PROCEDURE sp_CompanyAdmin_Login(
    IN p_email        VARCHAR(200),
    IN p_company_code VARCHAR(50)
)
BEGIN
    -- Result 1: user + role + company info
    SELECT
        cu.id, cu.company_id, cu.employee_code,
        cu.first_name, cu.last_name, cu.email, cu.mobile,
        cu.password_hash, cu.department, cu.designation,
        cu.role_id, cu.is_active, cu.last_login_at,
        cr.role_name,
        c.company_name, c.company_code, c.status AS company_status,
        c.theme_color
    FROM company_users cu
    JOIN companies c ON c.id = cu.company_id AND c.company_code = p_company_code
    LEFT JOIN company_roles cr ON cr.id = cu.role_id AND cr.company_id = cu.company_id
    WHERE cu.email = p_email
    LIMIT 1;

    -- Result 2: permissions for this user's role
    SELECT
        cp.module_key, cp.can_view, cp.can_create, cp.can_edit,
        cp.can_delete, cp.can_approve, cp.can_export
    FROM company_users cu
    JOIN companies c ON c.id = cu.company_id AND c.company_code = p_company_code
    JOIN company_permissions cp ON cp.role_id = cu.role_id AND cp.company_id = cu.company_id
    WHERE cu.email = p_email;
END$$

-- ============================================================
-- 2. AUTH — Update Last Login
-- ============================================================
DROP PROCEDURE IF EXISTS sp_CompanyAdmin_UpdateLastLogin$$
CREATE PROCEDURE sp_CompanyAdmin_UpdateLastLogin(IN p_user_id INT UNSIGNED)
BEGIN
    UPDATE company_users SET last_login_at = NOW() WHERE id = p_user_id;
END$$

-- ============================================================
-- 3. AUTH — Save Refresh Token
-- ============================================================
DROP PROCEDURE IF EXISTS sp_CompanyAdmin_SaveRefreshToken$$
CREATE PROCEDURE sp_CompanyAdmin_SaveRefreshToken(
    IN p_user_id    INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_token      VARCHAR(512),
    IN p_expires_at DATETIME
)
BEGIN
    -- Revoke old tokens for this user
    UPDATE company_user_refresh_tokens SET is_revoked = 1 WHERE user_id = p_user_id;
    -- Insert new
    INSERT INTO company_user_refresh_tokens (user_id, company_id, token, expires_at)
    VALUES (p_user_id, p_company_id, p_token, p_expires_at);
END$$

-- ============================================================
-- 4. AUTH — Get Refresh Token
-- ============================================================
DROP PROCEDURE IF EXISTS sp_CompanyAdmin_GetRefreshToken$$
CREATE PROCEDURE sp_CompanyAdmin_GetRefreshToken(IN p_token VARCHAR(512))
BEGIN
    SELECT rt.id, rt.user_id, rt.company_id, rt.token, rt.expires_at, rt.is_revoked,
           cu.email, cu.first_name, cu.last_name, cu.role_id,
           c.company_code
    FROM company_user_refresh_tokens rt
    JOIN company_users cu ON cu.id = rt.user_id
    JOIN companies c ON c.id = rt.company_id
    WHERE rt.token = p_token AND rt.is_revoked = 0
    LIMIT 1;
END$$

-- ============================================================
-- 5. AUTH — Revoke Refresh Token
-- ============================================================
DROP PROCEDURE IF EXISTS sp_CompanyAdmin_RevokeRefreshToken$$
CREATE PROCEDURE sp_CompanyAdmin_RevokeRefreshToken(IN p_token VARCHAR(512))
BEGIN
    UPDATE company_user_refresh_tokens SET is_revoked = 1 WHERE token = p_token;
END$$

-- ============================================================
-- 6. DASHBOARD — KPI Stats
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanyAdminDashboard$$
CREATE PROCEDURE sp_GetCompanyAdminDashboard(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        (SELECT COUNT(*) FROM company_users WHERE company_id = p_company_id)                        AS total_employees,
        (SELECT COUNT(*) FROM company_users WHERE company_id = p_company_id AND is_active = 1)      AS active_employees,
        (SELECT COUNT(*) FROM company_users WHERE company_id = p_company_id AND is_active = 0)      AS inactive_employees,
        (SELECT COUNT(*) FROM company_roles WHERE company_id = p_company_id AND is_active = 1)      AS total_roles,
        (SELECT COUNT(*) FROM company_audit_logs WHERE company_id = p_company_id
            AND action = 'LOGIN' AND DATE(created_at) = CURDATE())                                  AS logins_today,
        (SELECT COUNT(*) FROM company_audit_logs WHERE company_id = p_company_id
            AND action = 'LOGIN' AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY))               AS logins_this_month;
END$$

-- ============================================================
-- 7. DASHBOARD — Employee Growth Chart (last 12 months)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetEmployeeGrowthChart$$
CREATE PROCEDURE sp_GetEmployeeGrowthChart(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        DATE_FORMAT(created_at, '%b %Y') AS label,
        COUNT(*) AS value
    FROM company_users
    WHERE company_id = p_company_id
      AND created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY YEAR(created_at), MONTH(created_at);
END$$

-- ============================================================
-- 8. DASHBOARD — Login Activity Chart (last 30 days)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetLoginActivityChart$$
CREATE PROCEDURE sp_GetLoginActivityChart(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        DATE_FORMAT(created_at, '%d %b') AS label,
        COUNT(*) AS value
    FROM company_audit_logs
    WHERE company_id = p_company_id
      AND action = 'LOGIN'
      AND created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    GROUP BY DATE(created_at)
    ORDER BY DATE(created_at);
END$$

-- ============================================================
-- 9. EMPLOYEE — Get All (paginated, searchable)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetAllEmployees$$
CREATE PROCEDURE sp_GetAllEmployees(
    IN  p_company_id  INT UNSIGNED,
    IN  p_search      VARCHAR(200),
    IN  p_status      VARCHAR(20),
    IN  p_department  VARCHAR(100),
    IN  p_role_id     INT UNSIGNED,
    IN  p_page        INT,
    IN  p_page_size   INT,
    OUT p_total_count INT
)
BEGIN
    DECLARE v_offset INT DEFAULT (p_page - 1) * p_page_size;

    SELECT COUNT(*) INTO p_total_count
    FROM company_users cu
    LEFT JOIN company_roles cr ON cr.id = cu.role_id
    WHERE cu.company_id = p_company_id
      AND (p_search IS NULL OR p_search = '' OR
           cu.first_name LIKE CONCAT('%', p_search, '%') OR
           cu.last_name  LIKE CONCAT('%', p_search, '%') OR
           cu.email      LIKE CONCAT('%', p_search, '%') OR
           cu.employee_code LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR cu.is_active = IF(p_status = 'active', 1, 0))
      AND (p_department IS NULL OR p_department = '' OR cu.department = p_department)
      AND (p_role_id IS NULL OR p_role_id = 0 OR cu.role_id = p_role_id);

    SELECT
        cu.id, cu.company_id, cu.employee_code,
        cu.first_name, cu.last_name,
        CONCAT(cu.first_name, ' ', cu.last_name) AS full_name,
        cu.mobile, cu.email, cu.department, cu.designation,
        cu.reporting_manager_id, cu.role_id, cu.is_active,
        cu.last_login_at, cu.created_at,
        cr.role_name,
        CONCAT(mgr.first_name, ' ', mgr.last_name) AS reporting_manager_name
    FROM company_users cu
    LEFT JOIN company_roles cr ON cr.id = cu.role_id
    LEFT JOIN company_users mgr ON mgr.id = cu.reporting_manager_id
    WHERE cu.company_id = p_company_id
      AND (p_search IS NULL OR p_search = '' OR
           cu.first_name LIKE CONCAT('%', p_search, '%') OR
           cu.last_name  LIKE CONCAT('%', p_search, '%') OR
           cu.email      LIKE CONCAT('%', p_search, '%') OR
           cu.employee_code LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR cu.is_active = IF(p_status = 'active', 1, 0))
      AND (p_department IS NULL OR p_department = '' OR cu.department = p_department)
      AND (p_role_id IS NULL OR p_role_id = 0 OR cu.role_id = p_role_id)
    ORDER BY cu.created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

-- ============================================================
-- 10. EMPLOYEE — Get By ID
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetEmployeeById$$
CREATE PROCEDURE sp_GetEmployeeById(IN p_id INT UNSIGNED, IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        cu.id, cu.company_id, cu.employee_code,
        cu.first_name, cu.last_name,
        CONCAT(cu.first_name, ' ', cu.last_name) AS full_name,
        cu.mobile, cu.email, cu.department, cu.designation,
        cu.reporting_manager_id, cu.role_id, cu.is_active,
        cu.last_login_at, cu.created_at,
        cr.role_name,
        CONCAT(mgr.first_name, ' ', mgr.last_name) AS reporting_manager_name
    FROM company_users cu
    LEFT JOIN company_roles cr ON cr.id = cu.role_id
    LEFT JOIN company_users mgr ON mgr.id = cu.reporting_manager_id
    WHERE cu.id = p_id AND cu.company_id = p_company_id
    LIMIT 1;
END$$

-- ============================================================
-- 11. EMPLOYEE — Save (Upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveEmployee$$
CREATE PROCEDURE sp_SaveEmployee(
    IN p_id                     INT UNSIGNED,
    IN p_company_id             INT UNSIGNED,
    IN p_employee_code          VARCHAR(50),
    IN p_first_name             VARCHAR(100),
    IN p_last_name              VARCHAR(100),
    IN p_mobile                 VARCHAR(20),
    IN p_email                  VARCHAR(200),
    IN p_password_hash          VARCHAR(512),
    IN p_department             VARCHAR(100),
    IN p_designation            VARCHAR(100),
    IN p_reporting_manager_id   INT UNSIGNED,
    IN p_role_id                INT UNSIGNED,
    IN p_is_active              TINYINT(1),
    IN p_created_by             INT UNSIGNED
)
BEGIN
    DECLARE v_new_id INT UNSIGNED;

    IF p_id = 0 THEN
        INSERT INTO company_users (
            company_id, employee_code, first_name, last_name, mobile, email,
            password_hash, department, designation, reporting_manager_id, role_id, is_active, created_by
        ) VALUES (
            p_company_id, p_employee_code, p_first_name, p_last_name, p_mobile, p_email,
            p_password_hash, p_department, p_designation, IF(p_reporting_manager_id=0,NULL,p_reporting_manager_id), p_role_id, p_is_active, p_created_by
        );
        SET v_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE company_users SET
            employee_code       = p_employee_code,
            first_name          = p_first_name,
            last_name           = p_last_name,
            mobile              = p_mobile,
            email               = p_email,
            department          = p_department,
            designation         = p_designation,
            reporting_manager_id= IF(p_reporting_manager_id=0,NULL,p_reporting_manager_id),
            role_id             = p_role_id,
            is_active           = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SET v_new_id = p_id;
    END IF;

    SELECT v_new_id AS new_id;
END$$

-- ============================================================
-- 12. EMPLOYEE — Set Active Status
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SetEmployeeStatus$$
CREATE PROCEDURE sp_SetEmployeeStatus(
    IN p_id         INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_is_active  TINYINT(1)
)
BEGIN
    UPDATE company_users SET is_active = p_is_active WHERE id = p_id AND company_id = p_company_id;
END$$

-- ============================================================
-- 13. EMPLOYEE — Reset Password
-- ============================================================
DROP PROCEDURE IF EXISTS sp_ResetEmployeePassword$$
CREATE PROCEDURE sp_ResetEmployeePassword(
    IN p_id             INT UNSIGNED,
    IN p_company_id     INT UNSIGNED,
    IN p_password_hash  VARCHAR(512)
)
BEGIN
    UPDATE company_users SET password_hash = p_password_hash WHERE id = p_id AND company_id = p_company_id;
END$$

-- ============================================================
-- 14. EMPLOYEE — Get All Managers (dropdown)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetEmployeeManagers$$
CREATE PROCEDURE sp_GetEmployeeManagers(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, CONCAT(first_name, ' ', last_name) AS full_name
    FROM company_users
    WHERE company_id = p_company_id AND is_active = 1
    ORDER BY first_name;
END$$

-- ============================================================
-- 15. ROLE — Get All
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetAllRoles$$
CREATE PROCEDURE sp_GetAllRoles(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        r.id, r.company_id, r.role_name, r.description,
        r.is_system_role, r.is_active, r.created_at, r.updated_at,
        COUNT(u.id) AS user_count
    FROM company_roles r
    LEFT JOIN company_users u ON u.role_id = r.id AND u.company_id = r.company_id
    WHERE r.company_id = p_company_id
    GROUP BY r.id
    ORDER BY r.is_system_role DESC, r.role_name;
END$$

-- ============================================================
-- 16. ROLE — Get By ID
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetRoleById$$
CREATE PROCEDURE sp_GetRoleById(IN p_id INT UNSIGNED, IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        r.id, r.company_id, r.role_name, r.description,
        r.is_system_role, r.is_active, r.created_at, r.updated_at,
        COUNT(u.id) AS user_count
    FROM company_roles r
    LEFT JOIN company_users u ON u.role_id = r.id AND u.company_id = r.company_id
    WHERE r.id = p_id AND r.company_id = p_company_id
    GROUP BY r.id
    LIMIT 1;
END$$

-- ============================================================
-- 17. ROLE — Save (Upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveRole$$
CREATE PROCEDURE sp_SaveRole(
    IN p_id          INT UNSIGNED,
    IN p_company_id  INT UNSIGNED,
    IN p_role_name   VARCHAR(100),
    IN p_description VARCHAR(300),
    IN p_is_active   TINYINT(1)
)
BEGIN
    DECLARE v_new_id INT UNSIGNED;

    IF p_id = 0 THEN
        INSERT INTO company_roles (company_id, role_name, description, is_system_role, is_active)
        VALUES (p_company_id, p_role_name, p_description, 0, p_is_active);
        SET v_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE company_roles SET
            role_name   = p_role_name,
            description = p_description,
            is_active   = p_is_active
        WHERE id = p_id AND company_id = p_company_id AND is_system_role = 0;
        SET v_new_id = p_id;
    END IF;

    SELECT v_new_id AS new_id;
END$$

-- ============================================================
-- 18. ROLE — Delete
-- ============================================================
DROP PROCEDURE IF EXISTS sp_DeleteRole$$
CREATE PROCEDURE sp_DeleteRole(IN p_id INT UNSIGNED, IN p_company_id INT UNSIGNED)
BEGIN
    DECLARE v_user_count INT;
    SELECT COUNT(*) INTO v_user_count FROM company_users WHERE role_id = p_id AND company_id = p_company_id;
    IF v_user_count > 0 THEN
        SELECT 'Role has assigned users and cannot be deleted.' AS error_message;
    ELSE
        DELETE FROM company_roles WHERE id = p_id AND company_id = p_company_id AND is_system_role = 0;
        SELECT '' AS error_message;
    END IF;
END$$

-- ============================================================
-- 19. ROLE — Clone
-- ============================================================
DROP PROCEDURE IF EXISTS sp_CloneRole$$
CREATE PROCEDURE sp_CloneRole(
    IN p_source_id  INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_new_name   VARCHAR(100)
)
BEGIN
    DECLARE v_new_id INT UNSIGNED;

    -- Insert new role
    INSERT INTO company_roles (company_id, role_name, description, is_system_role, is_active)
    SELECT company_id, p_new_name, CONCAT('Cloned from: ', role_name), 0, 1
    FROM company_roles WHERE id = p_source_id AND company_id = p_company_id;

    SET v_new_id = LAST_INSERT_ID();

    -- Copy permissions
    INSERT INTO company_permissions (company_id, role_id, module_key, can_view, can_create, can_edit, can_delete, can_approve, can_export)
    SELECT company_id, v_new_id, module_key, can_view, can_create, can_edit, can_delete, can_approve, can_export
    FROM company_permissions WHERE role_id = p_source_id AND company_id = p_company_id;

    SELECT v_new_id AS new_id;
END$$

-- ============================================================
-- 20. PERMISSION — Get Role Permissions (full matrix)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetRolePermissions$$
CREATE PROCEDURE sp_GetRolePermissions(IN p_role_id INT UNSIGNED, IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        module_key, can_view, can_create, can_edit, can_delete, can_approve, can_export
    FROM company_permissions
    WHERE role_id = p_role_id AND company_id = p_company_id
    ORDER BY module_key;
END$$

-- ============================================================
-- 21. PERMISSION — Save Single Module Permission (upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveRolePermission$$
CREATE PROCEDURE sp_SaveRolePermission(
    IN p_role_id    INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_module_key VARCHAR(50),
    IN p_can_view   TINYINT(1),
    IN p_can_create TINYINT(1),
    IN p_can_edit   TINYINT(1),
    IN p_can_delete TINYINT(1),
    IN p_can_approve TINYINT(1),
    IN p_can_export TINYINT(1)
)
BEGIN
    INSERT INTO company_permissions
        (company_id, role_id, module_key, can_view, can_create, can_edit, can_delete, can_approve, can_export)
    VALUES
        (p_company_id, p_role_id, p_module_key, p_can_view, p_can_create, p_can_edit, p_can_delete, p_can_approve, p_can_export)
    ON DUPLICATE KEY UPDATE
        can_view    = p_can_view,
        can_create  = p_can_create,
        can_edit    = p_can_edit,
        can_delete  = p_can_delete,
        can_approve = p_can_approve,
        can_export  = p_can_export;
END$$

-- ============================================================
-- 22. SETTINGS — Get
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanySettings$$
CREATE PROCEDURE sp_GetCompanySettings(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, timezone, date_format, currency,
           notify_email, notify_sms, session_timeout_minutes,
           password_min_length, require_2fa, updated_at
    FROM company_settings
    WHERE company_id = p_company_id
    LIMIT 1;
END$$

-- ============================================================
-- 23. SETTINGS — Save (Upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveCompanySettings$$
CREATE PROCEDURE sp_SaveCompanySettings(
    IN p_company_id             INT UNSIGNED,
    IN p_timezone               VARCHAR(100),
    IN p_date_format            VARCHAR(30),
    IN p_currency               VARCHAR(10),
    IN p_notify_email           TINYINT(1),
    IN p_notify_sms             TINYINT(1),
    IN p_session_timeout_minutes INT,
    IN p_password_min_length    INT,
    IN p_require_2fa            TINYINT(1)
)
BEGIN
    INSERT INTO company_settings
        (company_id, timezone, date_format, currency, notify_email, notify_sms,
         session_timeout_minutes, password_min_length, require_2fa)
    VALUES
        (p_company_id, p_timezone, p_date_format, p_currency, p_notify_email, p_notify_sms,
         p_session_timeout_minutes, p_password_min_length, p_require_2fa)
    ON DUPLICATE KEY UPDATE
        timezone                = p_timezone,
        date_format             = p_date_format,
        currency                = p_currency,
        notify_email            = p_notify_email,
        notify_sms              = p_notify_sms,
        session_timeout_minutes = p_session_timeout_minutes,
        password_min_length     = p_password_min_length,
        require_2fa             = p_require_2fa;
END$$

-- ============================================================
-- 24. AUDIT LOG — Insert
-- ============================================================
DROP PROCEDURE IF EXISTS sp_LogAuditEvent$$
CREATE PROCEDURE sp_LogAuditEvent(
    IN p_company_id  INT UNSIGNED,
    IN p_user_id     INT UNSIGNED,
    IN p_user_name   VARCHAR(200),
    IN p_action      VARCHAR(100),
    IN p_entity_type VARCHAR(100),
    IN p_entity_id   INT UNSIGNED,
    IN p_description TEXT,
    IN p_ip_address  VARCHAR(50)
)
BEGIN
    INSERT INTO company_audit_logs
        (company_id, user_id, user_name, action, entity_type, entity_id, description, ip_address)
    VALUES
        (p_company_id, p_user_id, p_user_name, p_action, p_entity_type, p_entity_id, p_description, p_ip_address);
END$$

-- ============================================================
-- 25. AUDIT LOG — Get Paginated
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetAuditLogs$$
CREATE PROCEDURE sp_GetAuditLogs(
    IN  p_company_id  INT UNSIGNED,
    IN  p_from_date   DATE,
    IN  p_to_date     DATE,
    IN  p_action      VARCHAR(100),
    IN  p_page        INT,
    IN  p_page_size   INT,
    OUT p_total_count INT
)
BEGIN
    DECLARE v_offset INT DEFAULT (p_page - 1) * p_page_size;

    SELECT COUNT(*) INTO p_total_count
    FROM company_audit_logs
    WHERE company_id = p_company_id
      AND (p_from_date IS NULL OR DATE(created_at) >= p_from_date)
      AND (p_to_date   IS NULL OR DATE(created_at) <= p_to_date)
      AND (p_action    IS NULL OR p_action = '' OR action = p_action);

    SELECT id, company_id, user_id, user_name, action, entity_type, entity_id, description, ip_address, created_at
    FROM company_audit_logs
    WHERE company_id = p_company_id
      AND (p_from_date IS NULL OR DATE(created_at) >= p_from_date)
      AND (p_to_date   IS NULL OR DATE(created_at) <= p_to_date)
      AND (p_action    IS NULL OR p_action = '' OR action = p_action)
    ORDER BY created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

DELIMITER ;
