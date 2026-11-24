-- ============================================================
-- Zyro CRM + Commerce SaaS — Seed Data
-- Phase: Super Admin Module
-- ============================================================
-- NOTE: password_hash below is BCrypt hash of: Admin@123
-- ============================================================


-- Super Admin
INSERT IGNORE INTO super_admins (full_name, email, password_hash, is_active)
VALUES (
    'Super Admin',
    'superadmin@zyro.com',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/jFN.3Fh2S',
    1
);

-- Subscription Plans
INSERT IGNORE INTO subscription_plans (id, plan_name, plan_type, monthly_price, yearly_price, user_limit, storage_limit_gb, is_active) VALUES
(1, 'CRM Plan',      'crm',      999.00,  9999.00,   10,  5,  1),
(2, 'Commerce Plan', 'commerce', 1499.00, 14999.00,  20,  10, 1),
(3, 'Business Plan', 'business', 2499.00, 24999.00,  100, 50, 1);

-- Demo Company
INSERT IGNORE INTO companies (id, company_name, company_code, contact_person, email, mobile, address, theme_color, status)
VALUES (1, 'Zyro Demo Corp', 'ZYRODEMO', 'John Doe', 'demo@zyrodemo.com', '+91 9876543210', '123 Demo Street, Mumbai', '#6366f1', 'active');

-- Demo company modules
INSERT IGNORE INTO company_modules (company_id, crm_enabled, commerce_enabled)
VALUES (1, 1, 1);

-- Demo company subscription
INSERT IGNORE INTO company_subscriptions (company_id, plan_id, billing_cycle, start_date, end_date, status)
VALUES (1, 3, 'yearly', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 1 YEAR), 'active');

-- Demo CRM Config
INSERT IGNORE INTO crm_config (company_id, lead_import, lead_export, lead_assignment, lead_reminder, activity_log)
VALUES (1, 1, 1, 1, 1, 1);

-- Demo Commerce Config
INSERT IGNORE INTO commerce_config (
    company_id, cat_categories, cat_brands, cat_variants,
    inv_management,
    ord_partial_dispatch, ord_multiple_dispatches, ord_multiple_tracking,
    dlr_dealer_management, dlr_dealer_login, dlr_dealer_pricing,
    fs_visit_management, fs_gps_checkin, fs_order_on_behalf,
    cust_customer_login, cust_guest_checkout, cust_wishlist,
    pay_payment_gateway, pay_cod,
    web_blogs, web_testimonials, web_seo
) VALUES (1, 1,1,1, 1, 0,0,0, 0,0,0, 0,0,0, 1,1,1, 0,1, 0,0,0);

-- Demo Product Hierarchy
INSERT IGNORE INTO product_hierarchy_config (company_id, level_no, level_name, is_required, is_active) VALUES
(1, 1, 'Category',    1, 1),
(1, 2, 'Subcategory', 1, 1),
(1, 3, 'Brand',       0, 1);

-- Demo Branding
INSERT IGNORE INTO company_branding (company_id, theme_color, website_name, contact_email, contact_phone, contact_address)
VALUES (1, '#6366f1', 'Zyro Demo Corp', 'contact@zyrodemo.com', '+91 9876543210', '123 Demo Street, Mumbai');
