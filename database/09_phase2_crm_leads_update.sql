-- Add Industry and Website to crm_leads
ALTER TABLE crm_leads
ADD COLUMN industry VARCHAR(150) NULL AFTER email,
ADD COLUMN website VARCHAR(255) NULL AFTER industry;
