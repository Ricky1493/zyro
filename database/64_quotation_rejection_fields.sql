-- Migration 64: Add rejection tracking fields to crm_quotations

ALTER TABLE crm_quotations
    ADD COLUMN IF NOT EXISTS rejection_reason VARCHAR(500) NULL,
    ADD COLUMN IF NOT EXISTS rejected_at DATETIME NULL,
    ADD COLUMN IF NOT EXISTS rejected_by_name VARCHAR(150) NULL;
