-- ============================================================
-- SUPER ADMIN: Update Company Admin User
-- ============================================================
DELIMITER $$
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
