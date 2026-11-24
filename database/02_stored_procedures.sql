-- ============================================================
-- Zyro CRM + Commerce SaaS — Stored Procedures
-- Phase: Super Admin Module
-- ============================================================


DELIMITER $$

-- ============================================================
-- AUTH: Login
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SuperAdmin_Login$$
CREATE PROCEDURE sp_SuperAdmin_Login(IN p_email VARCHAR(200))
BEGIN
    SELECT id, full_name, email, password_hash, is_active, last_login_at
    FROM   super_admins
    WHERE  email = p_email
    LIMIT  1;
END$$

-- ============================================================
-- AUTH: Update last login
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SuperAdmin_UpdateLastLogin$$
CREATE PROCEDURE sp_SuperAdmin_UpdateLastLogin(IN p_id INT UNSIGNED)
BEGIN
    UPDATE super_admins SET last_login_at = NOW() WHERE id = p_id;
END$$

-- ============================================================
-- AUTH: Save Refresh Token
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveRefreshToken$$
CREATE PROCEDURE sp_SaveRefreshToken(
    IN p_admin_id   INT UNSIGNED,
    IN p_token      VARCHAR(512),
    IN p_expires_at DATETIME
)
BEGIN
    INSERT INTO refresh_tokens (admin_id, token, expires_at)
    VALUES (p_admin_id, p_token, p_expires_at);
END$$

-- ============================================================
-- AUTH: Get Refresh Token
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetRefreshToken$$
CREATE PROCEDURE sp_GetRefreshToken(IN p_token VARCHAR(512))
BEGIN
    SELECT rt.id, rt.admin_id, rt.token, rt.expires_at, rt.is_revoked,
           sa.email, sa.full_name, sa.is_active
    FROM   refresh_tokens rt
    JOIN   super_admins sa ON sa.id = rt.admin_id
    WHERE  rt.token = p_token
    LIMIT  1;
END$$

-- ============================================================
-- AUTH: Revoke Refresh Token
-- ============================================================
DROP PROCEDURE IF EXISTS sp_RevokeRefreshToken$$
CREATE PROCEDURE sp_RevokeRefreshToken(IN p_token VARCHAR(512))
BEGIN
    UPDATE refresh_tokens SET is_revoked = 1 WHERE token = p_token;
END$$

-- ============================================================
-- AUTH: Revoke All Tokens for Admin (Logout)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_RevokeAllTokensForAdmin$$
CREATE PROCEDURE sp_RevokeAllTokensForAdmin(IN p_admin_id INT UNSIGNED)
BEGIN
    UPDATE refresh_tokens SET is_revoked = 1 WHERE admin_id = p_admin_id;
END$$

-- ============================================================
-- DASHBOARD: Stats
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetDashboardStats$$
CREATE PROCEDURE sp_GetDashboardStats()
BEGIN
    SELECT
        (SELECT COUNT(*) FROM companies)                                AS total_companies,
        (SELECT COUNT(*) FROM companies WHERE status = 'active')        AS active_companies,
        (SELECT COUNT(*) FROM companies WHERE status = 'inactive')      AS inactive_companies,
        (SELECT COUNT(*) FROM companies WHERE status = 'suspended')     AS suspended_companies,
        0                                                               AS total_employees,
        0                                                               AS total_leads,
        0                                                               AS total_orders;
END$$

-- ============================================================
-- DASHBOARD: Company Growth (last 12 months)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanyGrowth$$
CREATE PROCEDURE sp_GetCompanyGrowth()
BEGIN
    SELECT
        DATE_FORMAT(created_at, '%b %Y') AS label,
        COUNT(*)                          AS value
    FROM companies
    WHERE created_at >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
    GROUP BY YEAR(created_at), MONTH(created_at)
    ORDER BY YEAR(created_at), MONTH(created_at);
END$$

-- ============================================================
-- DASHBOARD: Monthly Leads (placeholder — from company DBs)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetMonthlyLeads$$
CREATE PROCEDURE sp_GetMonthlyLeads()
BEGIN
    -- Placeholder: will aggregate from tenant schemas in Phase 2
    SELECT 'Jan' AS label, 0 AS value UNION ALL
    SELECT 'Feb', 0 UNION ALL SELECT 'Mar', 0 UNION ALL
    SELECT 'Apr', 0 UNION ALL SELECT 'May', 0 UNION ALL
    SELECT 'Jun', 0;
END$$

-- ============================================================
-- DASHBOARD: Monthly Orders (placeholder)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetMonthlyOrders$$
CREATE PROCEDURE sp_GetMonthlyOrders()
BEGIN
    SELECT 'Jan' AS label, 0 AS value UNION ALL
    SELECT 'Feb', 0 UNION ALL SELECT 'Mar', 0 UNION ALL
    SELECT 'Apr', 0 UNION ALL SELECT 'May', 0 UNION ALL
    SELECT 'Jun', 0;
END$$

-- ============================================================
-- COMPANY: Get All (with pagination + search)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetAllCompanies$$
CREATE PROCEDURE sp_GetAllCompanies(
    IN  p_search        VARCHAR(200),
    IN  p_status        VARCHAR(20),
    IN  p_page          INT,
    IN  p_page_size     INT,
    OUT p_total_count   INT
)
BEGIN
    DECLARE v_offset INT DEFAULT 0;
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) INTO p_total_count
    FROM companies c
    WHERE (p_search IS NULL OR p_search = ''
           OR c.company_name   LIKE CONCAT('%', p_search, '%')
           OR c.company_code   LIKE CONCAT('%', p_search, '%')
           OR c.contact_person LIKE CONCAT('%', p_search, '%')
           OR c.email          LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR c.status = p_status);

    SELECT c.id, c.company_name, c.company_code, c.contact_person,
           c.email, c.mobile, c.address, c.logo_url, c.theme_color,
           c.website_url, c.status, c.created_at, c.updated_at,
           sp.plan_name,
           cs.end_date AS subscription_end_date,
           cm.crm_enabled, cm.commerce_enabled
    FROM companies c
    LEFT JOIN company_subscriptions cs ON cs.company_id = c.id AND cs.status = 'active'
    LEFT JOIN subscription_plans sp ON sp.id = cs.plan_id
    LEFT JOIN company_modules cm ON cm.company_id = c.id
    WHERE (p_search IS NULL OR p_search = ''
           OR c.company_name   LIKE CONCAT('%', p_search, '%')
           OR c.company_code   LIKE CONCAT('%', p_search, '%')
           OR c.contact_person LIKE CONCAT('%', p_search, '%')
           OR c.email          LIKE CONCAT('%', p_search, '%'))
      AND (p_status IS NULL OR p_status = '' OR c.status = p_status)
    ORDER BY c.created_at DESC
    LIMIT  p_page_size OFFSET v_offset;
END$$

-- ============================================================
-- COMPANY: Get By Id
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanyById$$
CREATE PROCEDURE sp_GetCompanyById(IN p_id INT UNSIGNED)
BEGIN
    SELECT c.id, c.company_name, c.company_code, c.contact_person,
           c.email, c.mobile, c.address, c.logo_url, c.theme_color,
           c.website_url, c.status, c.created_at, c.updated_at,
           cm.crm_enabled, cm.commerce_enabled
    FROM   companies c
    LEFT JOIN company_modules cm ON cm.company_id = c.id
    WHERE  c.id = p_id
    LIMIT  1;
END$$

-- ============================================================
-- COMPANY: Save (Insert or Update)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveCompany$$
CREATE PROCEDURE sp_SaveCompany(
    IN p_id             INT UNSIGNED,
    IN p_company_name   VARCHAR(200),
    IN p_company_code   VARCHAR(50),
    IN p_contact_person VARCHAR(150),
    IN p_email          VARCHAR(200),
    IN p_mobile         VARCHAR(20),
    IN p_address        TEXT,
    IN p_logo_url       VARCHAR(500),
    IN p_theme_color    VARCHAR(10),
    IN p_website_url    VARCHAR(300),
    IN p_status         VARCHAR(20)
)
BEGIN
    IF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO companies (company_name, company_code, contact_person, email, mobile, address, logo_url, theme_color, website_url, status)
        VALUES (p_company_name, p_company_code, p_contact_person, p_email, p_mobile, p_address, p_logo_url, p_theme_color, p_website_url, p_status);
        SELECT LAST_INSERT_ID() AS new_id;
    ELSE
        UPDATE companies
        SET    company_name   = p_company_name,
               company_code   = p_company_code,
               contact_person = p_contact_person,
               email          = p_email,
               mobile         = p_mobile,
               address        = p_address,
               logo_url       = COALESCE(NULLIF(p_logo_url,''), logo_url),
               theme_color    = p_theme_color,
               website_url    = p_website_url,
               status         = p_status
        WHERE  id = p_id;
        SELECT p_id AS new_id;
    END IF;
END$$

-- ============================================================
-- COMPANY: Set Status (activate / suspend / deactivate)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SetCompanyStatus$$
CREATE PROCEDURE sp_SetCompanyStatus(
    IN p_id     INT UNSIGNED,
    IN p_status VARCHAR(20)
)
BEGIN
    UPDATE companies SET status = p_status WHERE id = p_id;
END$$

-- ============================================================
-- MODULES: Get Company Modules
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanyModules$$
CREATE PROCEDURE sp_GetCompanyModules(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, crm_enabled, commerce_enabled, sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled, updated_at
    FROM   company_modules
    WHERE  company_id = p_company_id
    LIMIT  1;
END$$

-- ============================================================
-- MODULES: Save Company Modules (upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveCompanyModules$$
CREATE PROCEDURE sp_SaveCompanyModules(
    IN p_company_id       INT UNSIGNED,
    IN p_crm_enabled      TINYINT(1),
    IN p_commerce_enabled TINYINT(1),
    IN p_sa_enquiry_enabled TINYINT(1),
    IN p_sa_customer_login_enabled TINYINT(1),
    IN p_sa_dealer_login_enabled TINYINT(1)
)
BEGIN
    INSERT INTO company_modules (company_id, crm_enabled, commerce_enabled, sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled)
    VALUES (p_company_id, p_crm_enabled, p_commerce_enabled, p_sa_enquiry_enabled, p_sa_customer_login_enabled, p_sa_dealer_login_enabled)
    ON DUPLICATE KEY UPDATE
        crm_enabled      = p_crm_enabled,
        commerce_enabled = p_commerce_enabled,
        sa_enquiry_enabled = p_sa_enquiry_enabled,
        sa_customer_login_enabled = p_sa_customer_login_enabled,
        sa_dealer_login_enabled = p_sa_dealer_login_enabled;
END$$

-- ============================================================
-- PLANS: Get All Plans
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetAllPlans$$
CREATE PROCEDURE sp_GetAllPlans()
BEGIN
    SELECT id, plan_name, plan_type, monthly_price, yearly_price,
           user_limit, storage_limit_gb, is_active, created_at
    FROM   subscription_plans
    ORDER BY monthly_price ASC;
END$$

-- ============================================================
-- PLANS: Get Plan By Id
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetPlanById$$
CREATE PROCEDURE sp_GetPlanById(IN p_id INT UNSIGNED)
BEGIN
    SELECT id, plan_name, plan_type, monthly_price, yearly_price,
           user_limit, storage_limit_gb, is_active, created_at
    FROM   subscription_plans
    WHERE  id = p_id
    LIMIT  1;
END$$

-- ============================================================
-- PLANS: Save Plan (Insert or Update)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SavePlan$$
CREATE PROCEDURE sp_SavePlan(
    IN p_id               INT UNSIGNED,
    IN p_plan_name        VARCHAR(100),
    IN p_plan_type        VARCHAR(20),
    IN p_monthly_price    DECIMAL(10,2),
    IN p_yearly_price     DECIMAL(10,2),
    IN p_user_limit       INT,
    IN p_storage_limit_gb INT,
    IN p_is_active        TINYINT(1)
)
BEGIN
    IF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO subscription_plans (plan_name, plan_type, monthly_price, yearly_price, user_limit, storage_limit_gb, is_active)
        VALUES (p_plan_name, p_plan_type, p_monthly_price, p_yearly_price, p_user_limit, p_storage_limit_gb, p_is_active);
        SELECT LAST_INSERT_ID() AS new_id;
    ELSE
        UPDATE subscription_plans
        SET    plan_name        = p_plan_name,
               plan_type        = p_plan_type,
               monthly_price    = p_monthly_price,
               yearly_price     = p_yearly_price,
               user_limit       = p_user_limit,
               storage_limit_gb = p_storage_limit_gb,
               is_active        = p_is_active
        WHERE  id = p_id;
        SELECT p_id AS new_id;
    END IF;
END$$

-- ============================================================
-- SUBSCRIPTIONS: Get Company Subscription
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanySubscription$$
CREATE PROCEDURE sp_GetCompanySubscription(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT cs.id, cs.company_id, cs.plan_id, cs.billing_cycle,
           cs.start_date, cs.end_date, cs.status,
           sp.plan_name, sp.plan_type, sp.monthly_price, sp.yearly_price,
           sp.user_limit, sp.storage_limit_gb
    FROM   company_subscriptions cs
    JOIN   subscription_plans sp ON sp.id = cs.plan_id
    WHERE  cs.company_id = p_company_id
    ORDER  BY cs.id DESC
    LIMIT  1;
END$$

-- ============================================================
-- SUBSCRIPTIONS: Assign Plan
-- ============================================================
DROP PROCEDURE IF EXISTS sp_AssignPlan$$
CREATE PROCEDURE sp_AssignPlan(
    IN p_company_id     INT UNSIGNED,
    IN p_plan_id        INT UNSIGNED,
    IN p_billing_cycle  VARCHAR(10),
    IN p_start_date     DATE,
    IN p_end_date       DATE
)
BEGIN
    -- Cancel existing active subscription
    UPDATE company_subscriptions
    SET    status = 'cancelled'
    WHERE  company_id = p_company_id AND status = 'active';

    -- Assign new plan
    INSERT INTO company_subscriptions (company_id, plan_id, billing_cycle, start_date, end_date, status)
    VALUES (p_company_id, p_plan_id, p_billing_cycle, p_start_date, p_end_date, 'active');
    SELECT LAST_INSERT_ID() AS new_id;
END$$

-- ============================================================
-- SUBSCRIPTIONS: Renew Plan
-- ============================================================
DROP PROCEDURE IF EXISTS sp_RenewPlan$$
CREATE PROCEDURE sp_RenewPlan(
    IN p_subscription_id INT UNSIGNED,
    IN p_new_end_date    DATE
)
BEGIN
    UPDATE company_subscriptions
    SET    end_date = p_new_end_date,
           status   = 'active'
    WHERE  id = p_subscription_id;
END$$

-- ============================================================
-- PRODUCT HIERARCHY: Get by Company
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetProductHierarchy$$
CREATE PROCEDURE sp_GetProductHierarchy(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, level_no, level_name, is_required, is_active, created_at
    FROM   product_hierarchy_config
    WHERE  company_id = p_company_id
    ORDER  BY level_no ASC;
END$$

-- ============================================================
-- PRODUCT HIERARCHY: Save Level (upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveProductHierarchyLevel$$
CREATE PROCEDURE sp_SaveProductHierarchyLevel(
    IN p_id          INT UNSIGNED,
    IN p_company_id  INT UNSIGNED,
    IN p_level_no    TINYINT,
    IN p_level_name  VARCHAR(100),
    IN p_is_required TINYINT(1),
    IN p_is_active   TINYINT(1)
)
BEGIN
    IF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO product_hierarchy_config (company_id, level_no, level_name, is_required, is_active)
        VALUES (p_company_id, p_level_no, p_level_name, p_is_required, p_is_active);
        SELECT LAST_INSERT_ID() AS new_id;
    ELSE
        UPDATE product_hierarchy_config
        SET    level_no    = p_level_no,
               level_name  = p_level_name,
               is_required = p_is_required,
               is_active   = p_is_active
        WHERE  id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    END IF;
END$$

-- ============================================================
-- PRODUCT HIERARCHY: Delete Level
-- ============================================================
DROP PROCEDURE IF EXISTS sp_DeleteHierarchyLevel$$
CREATE PROCEDURE sp_DeleteHierarchyLevel(IN p_id INT UNSIGNED, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM product_hierarchy_config WHERE id = p_id AND company_id = p_company_id;
END$$

-- ============================================================
-- CRM CONFIG: Get
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCRMConfig$$
CREATE PROCEDURE sp_GetCRMConfig(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, lead_import, lead_export, lead_assignment, lead_reminder, activity_log, updated_at
    FROM   crm_config
    WHERE  company_id = p_company_id
    LIMIT  1;
END$$

-- ============================================================
-- CRM CONFIG: Save (upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveCRMConfig$$
CREATE PROCEDURE sp_SaveCRMConfig(
    IN p_company_id      INT UNSIGNED,
    IN p_lead_import     TINYINT(1),
    IN p_lead_export     TINYINT(1),
    IN p_lead_assignment TINYINT(1),
    IN p_lead_reminder   TINYINT(1),
    IN p_activity_log    TINYINT(1)
)
BEGIN
    INSERT INTO crm_config (company_id, lead_import, lead_export, lead_assignment, lead_reminder, activity_log)
    VALUES (p_company_id, p_lead_import, p_lead_export, p_lead_assignment, p_lead_reminder, p_activity_log)
    ON DUPLICATE KEY UPDATE
        lead_import     = p_lead_import,
        lead_export     = p_lead_export,
        lead_assignment = p_lead_assignment,
        lead_reminder   = p_lead_reminder,
        activity_log    = p_activity_log;
END$$

-- ============================================================
-- COMMERCE CONFIG: Get
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCommerceConfig$$
CREATE PROCEDURE sp_GetCommerceConfig(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM commerce_config WHERE company_id = p_company_id LIMIT 1;
END$$

-- ============================================================
-- COMMERCE CONFIG: Save (upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveCommerceConfig$$
CREATE PROCEDURE sp_SaveCommerceConfig(
    IN p_company_id              INT UNSIGNED,
    IN p_inv_management          TINYINT(1),
    IN p_inv_low_stock_alerts    TINYINT(1),
    IN p_ord_partial_dispatch    TINYINT(1),
    IN p_ord_multiple_dispatches TINYINT(1),
    IN p_ord_multiple_tracking   TINYINT(1),
    IN p_ord_return_management   TINYINT(1),
    IN p_dlr_dealer_management   TINYINT(1),
    IN p_dlr_dealer_login        TINYINT(1),
    IN p_dlr_dealer_pricing      TINYINT(1),
    IN p_dlr_bulk_orders         TINYINT(1),
    IN p_fs_visit_management     TINYINT(1),
    IN p_fs_gps_checkin          TINYINT(1),
    IN p_fs_order_on_behalf      TINYINT(1),
    IN p_cust_customer_login     TINYINT(1),
    IN p_cust_guest_checkout     TINYINT(1),
    IN p_cust_wishlist           TINYINT(1),
    IN p_cust_loyalty_points     TINYINT(1),
    IN p_pay_payment_gateway     TINYINT(1),
    IN p_pay_cod                 TINYINT(1),
    IN p_pay_partial_payment     TINYINT(1),
    IN p_web_blogs               TINYINT(1),
    IN p_web_testimonials        TINYINT(1),
    IN p_web_seo                 TINYINT(1),
    IN p_website_ordering_mode   TINYINT(1)
)
BEGIN
    INSERT INTO commerce_config (
        company_id,
        inv_management, inv_low_stock_alerts,
        ord_partial_dispatch, ord_multiple_dispatches, ord_multiple_tracking, ord_return_management,
        dlr_dealer_management, dlr_dealer_login, dlr_dealer_pricing, dlr_bulk_orders,
        fs_visit_management, fs_gps_checkin, fs_order_on_behalf,
        cust_customer_login, cust_guest_checkout, cust_wishlist, cust_loyalty_points,
        pay_payment_gateway, pay_cod, pay_partial_payment,
        web_blogs, web_testimonials, web_seo, website_ordering_mode
    ) VALUES (
        p_company_id,
        p_inv_management, p_inv_low_stock_alerts,
        p_ord_partial_dispatch, p_ord_multiple_dispatches, p_ord_multiple_tracking, p_ord_return_management,
        p_dlr_dealer_management, p_dlr_dealer_login, p_dlr_dealer_pricing, p_dlr_bulk_orders,
        p_fs_visit_management, p_fs_gps_checkin, p_fs_order_on_behalf,
        p_cust_customer_login, p_cust_guest_checkout, p_cust_wishlist, p_cust_loyalty_points,
        p_pay_payment_gateway, p_pay_cod, p_pay_partial_payment,
        p_web_blogs, p_web_testimonials, p_web_seo, p_website_ordering_mode
    )
    ON DUPLICATE KEY UPDATE
        inv_management          = p_inv_management,
        inv_low_stock_alerts    = p_inv_low_stock_alerts,
        ord_partial_dispatch    = p_ord_partial_dispatch,
        ord_multiple_dispatches = p_ord_multiple_dispatches,
        ord_multiple_tracking   = p_ord_multiple_tracking,
        ord_return_management   = p_ord_return_management,
        dlr_dealer_management   = p_dlr_dealer_management,
        dlr_dealer_login        = p_dlr_dealer_login,
        dlr_dealer_pricing      = p_dlr_dealer_pricing,
        dlr_bulk_orders         = p_dlr_bulk_orders,
        fs_visit_management     = p_fs_visit_management,
        fs_gps_checkin          = p_fs_gps_checkin,
        fs_order_on_behalf      = p_fs_order_on_behalf,
        cust_customer_login     = p_cust_customer_login,
        cust_guest_checkout     = p_cust_guest_checkout,
        cust_wishlist           = p_cust_wishlist,
        cust_loyalty_points     = p_cust_loyalty_points,
        pay_payment_gateway     = p_pay_payment_gateway,
        pay_cod                 = p_pay_cod,
        pay_partial_payment     = p_pay_partial_payment,
        web_blogs               = p_web_blogs,
        web_testimonials        = p_web_testimonials,
        web_seo                 = p_web_seo,
        website_ordering_mode   = p_website_ordering_mode;
END$$

-- ============================================================
-- BRANDING: Get
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanyBranding$$
CREATE PROCEDURE sp_GetCompanyBranding(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, logo_url, favicon_url, theme_color,
           website_name, contact_email, contact_phone, contact_address, updated_at
    FROM   company_branding
    WHERE  company_id = p_company_id
    LIMIT  1;
END$$

-- ============================================================
-- BRANDING: Save (upsert)
-- ============================================================
DROP PROCEDURE IF EXISTS sp_SaveCompanyBranding$$
CREATE PROCEDURE sp_SaveCompanyBranding(
    IN p_company_id      INT UNSIGNED,
    IN p_logo_url        VARCHAR(500),
    IN p_favicon_url     VARCHAR(500),
    IN p_theme_color     VARCHAR(10),
    IN p_website_name    VARCHAR(200),
    IN p_contact_email   VARCHAR(200),
    IN p_contact_phone   VARCHAR(30),
    IN p_contact_address TEXT
)
BEGIN
    INSERT INTO company_branding (company_id, logo_url, favicon_url, theme_color, website_name, contact_email, contact_phone, contact_address)
    VALUES (p_company_id, p_logo_url, p_favicon_url, p_theme_color, p_website_name, p_contact_email, p_contact_phone, p_contact_address)
    ON DUPLICATE KEY UPDATE
        logo_url        = COALESCE(NULLIF(p_logo_url,''), logo_url),
        favicon_url     = COALESCE(NULLIF(p_favicon_url,''), favicon_url),
        theme_color     = p_theme_color,
        website_name    = p_website_name,
        contact_email   = p_contact_email,
        contact_phone   = p_contact_phone,
        contact_address = p_contact_address;
END$$

-- ============================================================
-- REPORTS: Company Report
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetCompanyReport$$
CREATE PROCEDURE sp_GetCompanyReport(
    IN p_from_date DATE,
    IN p_to_date   DATE
)
BEGIN
    SELECT c.id, c.company_name, c.company_code, c.email, c.status,
           c.created_at,
           sp.plan_name,
           cs.billing_cycle, cs.start_date, cs.end_date, cs.status AS sub_status,
           cm.crm_enabled, cm.commerce_enabled
    FROM   companies c
    LEFT JOIN company_subscriptions cs ON cs.company_id = c.id AND cs.status = 'active'
    LEFT JOIN subscription_plans sp ON sp.id = cs.plan_id
    LEFT JOIN company_modules cm ON cm.company_id = c.id
    WHERE  (p_from_date IS NULL OR DATE(c.created_at) >= p_from_date)
      AND  (p_to_date   IS NULL OR DATE(c.created_at) <= p_to_date)
    ORDER  BY c.created_at DESC;
END$$

-- ============================================================
-- REPORTS: Subscription Report
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetSubscriptionReport$$
CREATE PROCEDURE sp_GetSubscriptionReport()
BEGIN
    SELECT sp.plan_name, sp.plan_type,
           COUNT(cs.id)     AS total_subscriptions,
           SUM(CASE WHEN cs.status = 'active' THEN 1 ELSE 0 END) AS active_count,
           SUM(CASE WHEN cs.billing_cycle = 'monthly' THEN sp.monthly_price ELSE sp.yearly_price END) AS total_revenue
    FROM   company_subscriptions cs
    JOIN   subscription_plans sp ON sp.id = cs.plan_id
    GROUP  BY sp.id, sp.plan_name, sp.plan_type;
END$$

-- ============================================================
-- REPORTS: Usage Report
-- ============================================================
DROP PROCEDURE IF EXISTS sp_GetUsageReport$$
CREATE PROCEDURE sp_GetUsageReport()
BEGIN
    SELECT c.id, c.company_name, c.status,
           cm.crm_enabled, cm.commerce_enabled,
           sp.plan_name, sp.user_limit, sp.storage_limit_gb,
           cs.end_date,
           DATEDIFF(cs.end_date, NOW()) AS days_remaining
    FROM   companies c
    LEFT JOIN company_modules cm ON cm.company_id = c.id
    LEFT JOIN company_subscriptions cs ON cs.company_id = c.id AND cs.status = 'active'
    LEFT JOIN subscription_plans sp ON sp.id = cs.plan_id
    ORDER  BY c.company_name ASC;
END$$

DELIMITER ;
