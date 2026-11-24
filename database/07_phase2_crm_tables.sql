-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 2 — CRM Module
-- Tables
-- ============================================================

-- ============================================================
-- 1. CRM LEADS
-- ============================================================
CREATE TABLE IF NOT EXISTS crm_leads (
    id                      INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id              INT UNSIGNED    NOT NULL,
    lead_code               VARCHAR(50)     NOT NULL,
    lead_name               VARCHAR(150)    NOT NULL,
    company_name            VARCHAR(150)    NULL,
    contact_person          VARCHAR(150)    NULL,
    mobile                  VARCHAR(20)     NOT NULL,
    email                   VARCHAR(200)    NULL,
    address                 TEXT            NULL,
    city                    VARCHAR(100)    NULL,
    state                   VARCHAR(100)    NULL,
    requirement             TEXT            NULL,
    source                  VARCHAR(50)     NOT NULL DEFAULT 'Manual', 
    -- Website Enquiry, Product Enquiry, Dealer Enquiry, Manual, Excel Import, Referral
    status                  VARCHAR(50)     NOT NULL DEFAULT 'New', 
    -- New, Contacted, Interested, Follow-Up, Quotation Sent, Converted, Closed, Lost
    assigned_employee_id    INT UNSIGNED    NULL,
    remarks                 TEXT            NULL,
    created_by              INT UNSIGNED    NULL,
    created_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by              INT UNSIGNED    NULL,
    updated_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_crm_lead_code (company_id, lead_code),
    CONSTRAINT fk_crm_lead_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_crm_lead_assignee FOREIGN KEY (assigned_employee_id) REFERENCES company_users(id) ON DELETE SET NULL,
    CONSTRAINT fk_crm_lead_created FOREIGN KEY (created_by) REFERENCES company_users(id) ON DELETE SET NULL,
    CONSTRAINT fk_crm_lead_updated FOREIGN KEY (updated_by) REFERENCES company_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. CRM LEAD FOLLOW-UPS
-- ============================================================
CREATE TABLE IF NOT EXISTS crm_lead_followups (
    id                      INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id              INT UNSIGNED    NOT NULL,
    lead_id                 INT UNSIGNED    NOT NULL,
    followup_type           VARCHAR(50)     NOT NULL, 
    -- Call, Meeting, Visit, Reminder
    followup_date           DATETIME        NOT NULL,
    next_followup_date      DATETIME        NULL,
    remarks                 TEXT            NOT NULL,
    created_by              INT UNSIGNED    NOT NULL,
    created_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_crm_fu_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_crm_fu_lead FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE,
    CONSTRAINT fk_crm_fu_created FOREIGN KEY (created_by) REFERENCES company_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. CRM LEAD TIMELINE (Audit/Activity Log)
-- ============================================================
CREATE TABLE IF NOT EXISTS crm_lead_timeline (
    id                      INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id              INT UNSIGNED    NOT NULL,
    lead_id                 INT UNSIGNED    NOT NULL,
    action_type             VARCHAR(50)     NOT NULL, 
    -- Created, Assigned, StatusChanged, FollowUpAdded, Converted, Updated
    old_value               VARCHAR(255)    NULL,
    new_value               VARCHAR(255)    NULL,
    description             TEXT            NULL,
    created_by              INT UNSIGNED    NULL,
    created_at              DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_crm_tl_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_crm_tl_lead FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE CASCADE,
    CONSTRAINT fk_crm_tl_created FOREIGN KEY (created_by) REFERENCES company_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
