-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 1 — Company Admin Foundation
-- Stored Procedures: Super Admin → Create First Company Admin
-- (Add these to 05_phase1_sp.sql - Preview file for seeding)
-- ============================================================

DELIMITER $$

-- ============================================================
-- SEED DEFAULT ROLES for a company
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SeedDefaultRoles$$
CREATE PROCEDURE sp_SeedDefaultRoles(IN p_company_id INT UNSIGNED)
BEGIN
    -- Only seed if no roles exist for this company
    IF (SELECT COUNT(*) FROM company_roles WHERE company_id = p_company_id) = 0 THEN

        INSERT INTO company_roles (company_id, role_name, description, is_system_role, is_active)
        VALUES
            (p_company_id, 'Company Admin',     'Full access to all modules',           1, 1),
            (p_company_id, 'Sales Executive',   'Manage leads and follow-ups',          1, 1),
            (p_company_id, 'Sales Manager',     'Manage team and leads',                1, 1),
            (p_company_id, 'Product Manager',   'Manage products and catalog',          1, 1),
            (p_company_id, 'Inventory Manager', 'Manage inventory and stock',           1, 1),
            (p_company_id, 'Order Executive',   'Manage orders and dispatch',           1, 1),
            (p_company_id, 'Website Manager',   'Manage website content and settings',  1, 1);

        -- Seed full permissions for Company Admin role
        SET @admin_role_id = (
            SELECT id FROM company_roles
            WHERE company_id = p_company_id AND role_name = 'Company Admin'
            LIMIT 1
        );

        INSERT INTO company_permissions
            (company_id, role_id, module_key, can_view, can_create, can_edit, can_delete, can_approve, can_export)
        VALUES
            (p_company_id, @admin_role_id, 'dashboard',  1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'employees',  1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'roles',      1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'crm',        1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'products',   1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'customers',  1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'dealers',    1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'orders',     1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'inventory',  1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'visits',     1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'website',    1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'reports',    1,1,1,1,1,1),
            (p_company_id, @admin_role_id, 'settings',   1,1,1,1,1,1);

    END IF;
END$$

-- ============================================================
-- SUPER ADMIN: Create First Company Admin User
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SuperAdmin_CreateFirstCompanyAdmin$$
CREATE PROCEDURE sp_SuperAdmin_CreateFirstCompanyAdmin(
    IN p_company_id         INT UNSIGNED,
    IN p_employee_code      VARCHAR(50),
    IN p_first_name         VARCHAR(100),
    IN p_last_name          VARCHAR(100),
    IN p_mobile             VARCHAR(20),
    IN p_email              VARCHAR(200),
    IN p_password_hash      VARCHAR(512),
    IN p_department         VARCHAR(100),
    IN p_designation        VARCHAR(100)
)
BEGIN
    DECLARE v_role_id       INT UNSIGNED;
    DECLARE v_new_user_id   INT UNSIGNED;
    DECLARE v_email_exists  INT DEFAULT 0;

    -- Check email uniqueness
    SELECT COUNT(*) INTO v_email_exists FROM company_users WHERE email = p_email AND company_id = p_company_id;

    IF v_email_exists > 0 THEN
        SELECT 0 AS new_id, 'Email already exists.' AS error_message;
    ELSE
        -- Seed default roles if not already done
        CALL sp_SeedDefaultRoles(p_company_id);

        -- Get Company Admin role id
        SELECT id INTO v_role_id
        FROM company_roles
        WHERE company_id = p_company_id AND role_name = 'Company Admin'
        LIMIT 1;

        -- Insert user
        INSERT INTO company_users (
            company_id, employee_code, first_name, last_name,
            mobile, email, password_hash, department, designation,
            role_id, is_active
        ) VALUES (
            p_company_id, p_employee_code, p_first_name, p_last_name,
            p_mobile, p_email, p_password_hash, p_department, p_designation,
            v_role_id, 1
        );

        SET v_new_user_id = LAST_INSERT_ID();

        -- Log audit
        INSERT INTO company_audit_logs (company_id, user_id, user_name, action, entity_type, entity_id, description)
        VALUES (p_company_id, v_new_user_id, CONCAT(p_first_name, ' ', p_last_name),
                'EMPLOYEE_CREATED', 'company_users', v_new_user_id,
                CONCAT('First Company Admin created by Super Admin: ', p_email));

        SELECT v_new_user_id AS new_id, '' AS error_message;
    END IF;
END$$

-- ============================================================
-- SUPER ADMIN: Get Company Admin User (first admin for a company)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SuperAdmin_GetCompanyAdminUser$$
CREATE PROCEDURE sp_SuperAdmin_GetCompanyAdminUser(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        cu.id, cu.company_id, cu.employee_code, cu.first_name, cu.last_name,
        cu.mobile, cu.email, cu.department, cu.designation,
        cu.is_active, cu.last_login_at, cu.created_at,
        cr.role_name
    FROM company_users cu
    LEFT JOIN company_roles cr ON cr.id = cu.role_id
    WHERE cu.company_id = p_company_id
      AND cr.role_name = 'Company Admin'
    ORDER BY cu.id ASC
    LIMIT 1;
END$$

-- ============================================================
-- SUPER ADMIN: Check if Company has Admin User
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SuperAdmin_HasCompanyAdmin$$
CREATE PROCEDURE sp_SuperAdmin_HasCompanyAdmin(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT
        CASE
            WHEN COUNT(cu.id) > 0 THEN 1
            ELSE 0
        END AS has_admin,
        COUNT(cu.id) AS total_users
    FROM company_users cu
    LEFT JOIN company_roles cr ON cr.id = cu.role_id AND cr.role_name = 'Company Admin'
    WHERE cu.company_id = p_company_id;
END$$

-- ============================================================
-- SUPER ADMIN: Update Company Admin User
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SuperAdmin_UpdateCompanyAdmin$$
CREATE PROCEDURE sp_SuperAdmin_UpdateCompanyAdmin(
    IN p_user_id            INT UNSIGNED,
    IN p_company_id         INT UNSIGNED,
    IN p_employee_code      VARCHAR(50),
    IN p_first_name         VARCHAR(100),
    IN p_last_name          VARCHAR(100),
    IN p_mobile             VARCHAR(20),
    IN p_email              VARCHAR(200),
    IN p_password_hash      VARCHAR(512),
    IN p_department         VARCHAR(100),
    IN p_designation        VARCHAR(100)
)
BEGIN
    DECLARE v_email_exists  INT DEFAULT 0;

    -- Check email uniqueness (excluding current user)
    SELECT COUNT(*) INTO v_email_exists 
    FROM company_users 
    WHERE email = p_email AND company_id = p_company_id AND id != p_user_id;

    IF v_email_exists > 0 THEN
        SELECT 0 AS new_id, 'Email already exists.' AS error_message;
    ELSE
        -- Update user
        UPDATE company_users SET
            employee_code = p_employee_code,
            first_name = p_first_name,
            last_name = p_last_name,
            mobile = p_mobile,
            email = p_email,
            password_hash = COALESCE(NULLIF(p_password_hash, ''), password_hash),
            department = p_department,
            designation = p_designation
        WHERE id = p_user_id AND company_id = p_company_id;

        -- Log audit
        INSERT INTO company_audit_logs (company_id, user_id, user_name, action, entity_type, entity_id, description)
        VALUES (p_company_id, p_user_id, CONCAT(p_first_name, ' ', p_last_name),
                'EMPLOYEE_UPDATED', 'company_users', p_user_id,
                CONCAT('Company Admin updated by Super Admin: ', p_email));

        SELECT p_user_id AS new_id, '' AS error_message;
    END IF;
END$$

DELIMITER ;
