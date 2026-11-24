-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 1 — Forgot Password (Company Users)
-- Tables & Stored Procedures
-- ============================================================

-- 1. ADD RESET OTP FIELDS TO COMPANY USERS
-- ============================================================
ALTER TABLE company_users 
ADD COLUMN IF NOT EXISTS reset_otp VARCHAR(10) NULL,
ADD COLUMN IF NOT EXISTS reset_otp_expiry DATETIME NULL;

-- 2. STORED PROCEDURES
-- ============================================================

DELIMITER $$

-- ------------------------------------------------------------
-- SP: Set Reset OTP
-- Sets the OTP and its expiry for a specific email if it exists.
-- Returns the company_id and first_name so the API can send the email using the correct company's settings.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_CompanyUser_SetOTP$$
CREATE PROCEDURE sp_CompanyUser_SetOTP(
    IN p_email VARCHAR(200),
    IN p_otp VARCHAR(10),
    IN p_expiry_minutes INT
)
BEGIN
    DECLARE v_user_id INT UNSIGNED;
    DECLARE v_company_id INT UNSIGNED;
    DECLARE v_first_name VARCHAR(100);

    -- Find the active user by email
    SELECT id, company_id, first_name INTO v_user_id, v_company_id, v_first_name
    FROM company_users
    WHERE email = p_email AND is_active = 1
    LIMIT 1;

    IF v_user_id IS NULL THEN
        SELECT 0 AS success, 'User not found or inactive.' AS error_message;
    ELSE
        -- Update OTP
        UPDATE company_users
        SET reset_otp = p_otp,
            reset_otp_expiry = DATE_ADD(CURRENT_TIMESTAMP, INTERVAL p_expiry_minutes MINUTE),
            updated_at = CURRENT_TIMESTAMP
        WHERE id = v_user_id;

        -- Return success and details needed for email sending
        SELECT 1 AS success, v_company_id AS company_id, v_first_name AS first_name, '' AS error_message;
    END IF;
END$$

-- ------------------------------------------------------------
-- SP: Verify Reset OTP
-- Verifies if the provided OTP matches and is not expired.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_CompanyUser_VerifyOTP$$
CREATE PROCEDURE sp_CompanyUser_VerifyOTP(
    IN p_email VARCHAR(200),
    IN p_otp VARCHAR(10)
)
BEGIN
    DECLARE v_user_id INT UNSIGNED;
    DECLARE v_db_otp VARCHAR(10);
    DECLARE v_expiry DATETIME;

    SELECT id, reset_otp, reset_otp_expiry INTO v_user_id, v_db_otp, v_expiry
    FROM company_users
    WHERE email = p_email AND is_active = 1
    LIMIT 1;

    IF v_user_id IS NULL THEN
        SELECT 0 AS success, 'User not found or inactive.' AS error_message;
    ELSEIF v_db_otp IS NULL OR v_db_otp != p_otp THEN
        SELECT 0 AS success, 'Invalid OTP.' AS error_message;
    ELSEIF CURRENT_TIMESTAMP > v_expiry THEN
        SELECT 0 AS success, 'OTP has expired.' AS error_message;
    ELSE
        SELECT 1 AS success, '' AS error_message;
    END IF;
END$$

-- ------------------------------------------------------------
-- SP: Update Password
-- Resets the password and clears the OTP.
-- ------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_CompanyUser_UpdatePassword$$
CREATE PROCEDURE sp_CompanyUser_UpdatePassword(
    IN p_email VARCHAR(200),
    IN p_otp VARCHAR(10),
    IN p_password_hash VARCHAR(512)
)
BEGIN
    DECLARE v_user_id INT UNSIGNED;
    DECLARE v_db_otp VARCHAR(10);
    DECLARE v_expiry DATETIME;

    -- Double check OTP just in case
    SELECT id, reset_otp, reset_otp_expiry INTO v_user_id, v_db_otp, v_expiry
    FROM company_users
    WHERE email = p_email AND is_active = 1
    LIMIT 1;

    IF v_user_id IS NULL THEN
        SELECT 0 AS success, 'User not found or inactive.' AS error_message;
    ELSEIF v_db_otp IS NULL OR v_db_otp != p_otp THEN
        SELECT 0 AS success, 'Invalid OTP.' AS error_message;
    ELSEIF CURRENT_TIMESTAMP > v_expiry THEN
        SELECT 0 AS success, 'OTP has expired.' AS error_message;
    ELSE
        -- Update Password and clear OTP
        UPDATE company_users
        SET password_hash = p_password_hash,
            reset_otp = NULL,
            reset_otp_expiry = NULL,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = v_user_id;

        -- Clear refresh tokens so they are forced to re-login everywhere (security measure)
        DELETE FROM company_user_refresh_tokens WHERE user_id = v_user_id;

        SELECT 1 AS success, '' AS error_message;
    END IF;
END$$

DELIMITER ;
