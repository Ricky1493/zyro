-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 1 — Company Admin Foundation
-- Tables
-- ============================================================

-- ============================================================
-- 1. COMPANY USERS (Employees with login access)
-- ============================================================
CREATE TABLE IF NOT EXISTS company_users (
    id                      INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id              INT UNSIGNED    NOT NULL,
    employee_code           VARCHAR(50)     NOT NULL,
    first_name              VARCHAR(100)    NOT NULL,
    last_name               VARCHAR(100)    NOT NULL,
    mobile                  VARCHAR(20)     NOT NULL,
    email                   VARCHAR(200)    NOT NULL,
    password_hash           VARCHAR(512)    NOT NULL,
    department              VARCHAR(100)    NULL,
    designation             VARCHAR(100)    NULL,
    reporting_manager_id    INT UNSIGNED    NULL,
    role_id                 INT UNSIGNED    NULL,
    is_active               TINYINT(1)      NOT NULL DEFAULT 1,
    last_login_at           DATETIME        NULL,
    created_by              INT UNSIGNED    NULL,
    created_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_cu_email (company_id, email),
    UNIQUE KEY uq_cu_code (company_id, employee_code),
    CONSTRAINT fk_cu_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_cu_manager FOREIGN KEY (reporting_manager_id) REFERENCES company_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. COMPANY USER REFRESH TOKENS
-- ============================================================
CREATE TABLE IF NOT EXISTS company_user_refresh_tokens (
    id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED    NOT NULL,
    company_id  INT UNSIGNED    NOT NULL,
    token       VARCHAR(512)    NOT NULL,
    expires_at  DATETIME        NOT NULL,
    is_revoked  TINYINT(1)      NOT NULL DEFAULT 0,
    created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_curt_token (token),
    CONSTRAINT fk_curt_user    FOREIGN KEY (user_id)    REFERENCES company_users(id) ON DELETE CASCADE,
    CONSTRAINT fk_curt_company FOREIGN KEY (company_id) REFERENCES companies(id)     ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. COMPANY ROLES
-- ============================================================
CREATE TABLE IF NOT EXISTS company_roles (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED    NOT NULL,
    role_name       VARCHAR(100)    NOT NULL,
    description     VARCHAR(300)    NULL,
    is_system_role  TINYINT(1)      NOT NULL DEFAULT 0,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_cr_name (company_id, role_name),
    CONSTRAINT fk_cr_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. COMPANY PERMISSIONS (Permission Matrix per Role per Module)
-- ============================================================
CREATE TABLE IF NOT EXISTS company_permissions (
    id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id  INT UNSIGNED    NOT NULL,
    role_id     INT UNSIGNED    NOT NULL,
    module_key  VARCHAR(50)     NOT NULL,
    can_view    TINYINT(1)      NOT NULL DEFAULT 0,
    can_create  TINYINT(1)      NOT NULL DEFAULT 0,
    can_edit    TINYINT(1)      NOT NULL DEFAULT 0,
    can_delete  TINYINT(1)      NOT NULL DEFAULT 0,
    can_approve TINYINT(1)      NOT NULL DEFAULT 0,
    can_export  TINYINT(1)      NOT NULL DEFAULT 0,
    updated_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_cp_role_module (role_id, module_key),
    CONSTRAINT fk_cp_company FOREIGN KEY (company_id) REFERENCES companies(id)     ON DELETE CASCADE,
    CONSTRAINT fk_cp_role    FOREIGN KEY (role_id)    REFERENCES company_roles(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. COMPANY AUDIT LOGS
-- ============================================================
CREATE TABLE IF NOT EXISTS company_audit_logs (
    id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id  INT UNSIGNED    NOT NULL,
    user_id     INT UNSIGNED    NULL,
    user_name   VARCHAR(200)    NULL,
    action      VARCHAR(100)    NOT NULL,
    entity_type VARCHAR(100)    NULL,
    entity_id   INT UNSIGNED    NULL,
    description TEXT            NULL,
    ip_address  VARCHAR(50)     NULL,
    created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_cal_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. COMPANY SETTINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS company_settings (
    id                      INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id              INT UNSIGNED    NOT NULL,
    timezone                VARCHAR(100)    NOT NULL DEFAULT 'Asia/Kolkata',
    date_format             VARCHAR(30)     NOT NULL DEFAULT 'DD/MM/YYYY',
    currency                VARCHAR(10)     NOT NULL DEFAULT 'INR',
    notify_email            TINYINT(1)      NOT NULL DEFAULT 1,
    notify_sms              TINYINT(1)      NOT NULL DEFAULT 0,
    session_timeout_minutes INT             NOT NULL DEFAULT 60,
    password_min_length     INT             NOT NULL DEFAULT 8,
    require_2fa             TINYINT(1)      NOT NULL DEFAULT 0,
    updated_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_cset_company (company_id),
    CONSTRAINT fk_cset_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
