-- ============================================================
-- Zyro CRM - Advanced Borg CRM 7 Modules Schema Updates
-- ============================================================

-- 1. Extend crm_lead_followups for Dedicated Workspace
ALTER TABLE crm_lead_followups
    ADD COLUMN IF NOT EXISTS outcome_status VARCHAR(30) NOT NULL DEFAULT 'Pending',
    ADD COLUMN IF NOT EXISTS outcome_remarks TEXT NULL,
    ADD COLUMN IF NOT EXISTS completed_at DATETIME NULL,
    ADD COLUMN IF NOT EXISTS priority VARCHAR(20) NOT NULL DEFAULT 'Medium';

-- 2. Extend crm_leads for Lead Scoring & Aging
ALTER TABLE crm_leads
    ADD COLUMN IF NOT EXISTS lead_score INT NOT NULL DEFAULT 50,
    ADD COLUMN IF NOT EXISTS lead_grade VARCHAR(10) NOT NULL DEFAULT 'Warm';

-- 3. Sales Targets Setting Table
CREATE TABLE IF NOT EXISTS crm_sales_targets (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    employee_id INT UNSIGNED NOT NULL,
    period_type VARCHAR(20) NOT NULL DEFAULT 'Monthly', -- 'Monthly', 'Quarterly', 'Annual'
    period_key VARCHAR(20) NOT NULL, -- e.g. '2026-11', '2026-Q4', '2026'
    target_revenue DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    target_leads INT NOT NULL DEFAULT 0,
    target_deals INT NOT NULL DEFAULT 0,
    notes TEXT NULL,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_target_emp_period (company_id, employee_id, period_key),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES company_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Extend bill_sales_invoices for Lead Proforma & Tax Conversion
ALTER TABLE bill_sales_invoices
    ADD COLUMN IF NOT EXISTS lead_id INT UNSIGNED NULL,
    ADD COLUMN IF NOT EXISTS proforma_parent_id INT UNSIGNED NULL;
