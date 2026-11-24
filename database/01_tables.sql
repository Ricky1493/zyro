
-- ============================================================
-- 1. SUPER ADMINS
-- ============================================================
CREATE TABLE IF NOT EXISTS super_admins (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    full_name       VARCHAR(150)    NOT NULL,
    email           VARCHAR(200)    NOT NULL,
    password_hash   VARCHAR(512)    NOT NULL,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    last_login_at   DATETIME        NULL,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_super_admins_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. REFRESH TOKENS
-- ============================================================
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    admin_id        INT UNSIGNED    NOT NULL,
    token           VARCHAR(512)    NOT NULL,
    expires_at      DATETIME        NOT NULL,
    is_revoked      TINYINT(1)      NOT NULL DEFAULT 0,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_refresh_tokens_token (token),
    CONSTRAINT fk_rt_admin FOREIGN KEY (admin_id) REFERENCES super_admins(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. COMPANIES
-- ============================================================
CREATE TABLE IF NOT EXISTS companies (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_name    VARCHAR(200)    NOT NULL,
    company_code    VARCHAR(50)     NOT NULL,
    contact_person  VARCHAR(150)    NOT NULL,
    email           VARCHAR(200)    NOT NULL,
    mobile          VARCHAR(20)     NOT NULL,
    address         TEXT            NULL,
    logo_url        VARCHAR(500)    NULL,
    theme_color     VARCHAR(10)     NOT NULL DEFAULT '#1976d2',
    website_url     VARCHAR(300)    NULL,
    status          ENUM('active','inactive','suspended') NOT NULL DEFAULT 'active',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_companies_code (company_code),
    UNIQUE KEY uq_companies_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. COMPANY MODULES
-- ============================================================
CREATE TABLE IF NOT EXISTS company_modules (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED    NOT NULL,
    crm_enabled     TINYINT(1)      NOT NULL DEFAULT 0,
    commerce_enabled TINYINT(1)     NOT NULL DEFAULT 0,
    sa_enquiry_enabled TINYINT(1)   NOT NULL DEFAULT 1,
    sa_customer_login_enabled TINYINT(1) NOT NULL DEFAULT 1,
    sa_dealer_login_enabled TINYINT(1) NOT NULL DEFAULT 1,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_company_modules_cid (company_id),
    CONSTRAINT fk_cm_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. SUBSCRIPTION PLANS
-- ============================================================
CREATE TABLE IF NOT EXISTS subscription_plans (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    plan_name       VARCHAR(100)    NOT NULL,
    plan_type       ENUM('crm','commerce','business') NOT NULL DEFAULT 'business',
    monthly_price   DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    yearly_price    DECIMAL(10,2)   NOT NULL DEFAULT 0.00,
    user_limit      INT             NOT NULL DEFAULT 10,
    storage_limit_gb INT            NOT NULL DEFAULT 5,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. COMPANY SUBSCRIPTIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS company_subscriptions (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED    NOT NULL,
    plan_id         INT UNSIGNED    NOT NULL,
    billing_cycle   ENUM('monthly','yearly') NOT NULL DEFAULT 'monthly',
    start_date      DATE            NOT NULL,
    end_date        DATE            NOT NULL,
    status          ENUM('active','expired','cancelled') NOT NULL DEFAULT 'active',
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_cs_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_cs_plan   FOREIGN KEY (plan_id)    REFERENCES subscription_plans(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 7. PRODUCT HIERARCHY CONFIG
-- ============================================================
CREATE TABLE IF NOT EXISTS product_hierarchy_config (
    id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id  INT UNSIGNED    NOT NULL,
    level_no    TINYINT         NOT NULL,
    level_name  VARCHAR(100)    NOT NULL,
    is_required TINYINT(1)      NOT NULL DEFAULT 1,
    is_active   TINYINT(1)      NOT NULL DEFAULT 1,
    created_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_phc_company_level (company_id, level_no),
    CONSTRAINT fk_phc_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 8. CRM CONFIG
-- ============================================================
CREATE TABLE IF NOT EXISTS crm_config (
    id                  INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id          INT UNSIGNED    NOT NULL,
    lead_import         TINYINT(1)      NOT NULL DEFAULT 1,
    lead_export         TINYINT(1)      NOT NULL DEFAULT 1,
    lead_assignment     TINYINT(1)      NOT NULL DEFAULT 1,
    lead_reminder       TINYINT(1)      NOT NULL DEFAULT 1,
    activity_log        TINYINT(1)      NOT NULL DEFAULT 1,
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_crm_config_cid (company_id),
    CONSTRAINT fk_crmc_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 9. COMMERCE CONFIG
-- ============================================================
CREATE TABLE IF NOT EXISTS commerce_config (
    id                          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id                  INT UNSIGNED    NOT NULL,
    -- Catalog (Removed legacy category/brand settings)
    -- Inventory
    inv_management              TINYINT(1)      NOT NULL DEFAULT 1,
    inv_low_stock_alerts        TINYINT(1)      NOT NULL DEFAULT 0,
    -- Orders
    ord_partial_dispatch        TINYINT(1)      NOT NULL DEFAULT 0,
    ord_multiple_dispatches     TINYINT(1)      NOT NULL DEFAULT 0,
    ord_multiple_tracking       TINYINT(1)      NOT NULL DEFAULT 0,
    ord_return_management       TINYINT(1)      NOT NULL DEFAULT 0,
    -- Dealer
    dlr_dealer_management       TINYINT(1)      NOT NULL DEFAULT 0,
    dlr_dealer_login            TINYINT(1)      NOT NULL DEFAULT 0,
    dlr_dealer_pricing          TINYINT(1)      NOT NULL DEFAULT 0,
    dlr_bulk_orders             TINYINT(1)      NOT NULL DEFAULT 0,
    -- Field Sales
    fs_visit_management         TINYINT(1)      NOT NULL DEFAULT 0,
    fs_gps_checkin              TINYINT(1)      NOT NULL DEFAULT 0,
    fs_order_on_behalf          TINYINT(1)      NOT NULL DEFAULT 0,
    -- Customer
    cust_customer_login         TINYINT(1)      NOT NULL DEFAULT 1,
    cust_guest_checkout         TINYINT(1)      NOT NULL DEFAULT 1,
    cust_wishlist               TINYINT(1)      NOT NULL DEFAULT 1,
    cust_loyalty_points         TINYINT(1)      NOT NULL DEFAULT 0,
    -- Payments
    pay_payment_gateway         TINYINT(1)      NOT NULL DEFAULT 0,
    pay_cod                     TINYINT(1)      NOT NULL DEFAULT 1,
    pay_partial_payment         TINYINT(1)      NOT NULL DEFAULT 0,
    -- Website
    web_blogs                   TINYINT(1)      NOT NULL DEFAULT 0,
    web_testimonials            TINYINT(1)      NOT NULL DEFAULT 0,
    web_seo                     TINYINT(1)      NOT NULL DEFAULT 0,
    website_ordering_mode       TINYINT(1)      NOT NULL DEFAULT 3, -- 1=Enquiry, 2=Order, 3=Both
    updated_at                  DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_commerce_config_cid (company_id),
    CONSTRAINT fk_cc_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 10. COMPANY BRANDING
-- ============================================================
CREATE TABLE IF NOT EXISTS company_branding (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED    NOT NULL,
    logo_url        VARCHAR(500)    NULL,
    favicon_url     VARCHAR(500)    NULL,
    theme_color     VARCHAR(10)     NOT NULL DEFAULT '#1976d2',
    website_name    VARCHAR(200)    NULL,
    contact_email   VARCHAR(200)    NULL,
    contact_phone   VARCHAR(30)     NULL,
    contact_address TEXT            NULL,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_branding_cid (company_id),
    CONSTRAINT fk_cb_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
