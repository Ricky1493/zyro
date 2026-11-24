ALTER TABLE company_users DROP INDEX uq_cu_email;
ALTER TABLE company_users ADD UNIQUE KEY uq_cu_email (company_id, email);
