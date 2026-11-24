-- 08_email_settings_tables.sql

-- Drop the old tables if they exist
DROP TABLE IF EXISTS CompanyEmailSettings;
DROP TABLE IF EXISTS EmailProviders;

-- 1. Unified Company Email Settings Table
CREATE TABLE IF NOT EXISTS CompanyEmailSettings (
    CompanyEmailSettingId INT UNSIGNED NOT NULL AUTO_INCREMENT,
    CompanyId INT UNSIGNED NOT NULL,
    
    -- Provider Selection
    ProviderName VARCHAR(100) NOT NULL, -- Way2Web API / SMTP / SendGrid / SES / Mailgun
    ProviderType VARCHAR(20) NOT NULL,  -- API, SMTP
    
    -- API Credentials (Nullable because some might use SMTP)
    ApiUrl VARCHAR(255) NULL,
    ApiUsername VARCHAR(100) NULL,
    ApiPassword VARCHAR(255) NULL,
    
    -- SMTP Credentials (Nullable because some might use API)
    SMTPHost VARCHAR(100) NULL,
    SMTPPort INT NULL,
    EnableSSL BOOLEAN NOT NULL DEFAULT 0,
    
    -- Sender Information
    SenderId VARCHAR(50) NULL,
    FromName VARCHAR(100) NULL,
    FromEmail VARCHAR(150) NULL,
    ReplyToEmail VARCHAR(150) NULL,
    
    -- Status
    IsActive BOOLEAN NOT NULL DEFAULT 1,
    CreatedOn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UpdatedOn DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    
    PRIMARY KEY (CompanyEmailSettingId),
    UNIQUE KEY uq_company_email_setting (CompanyId),
    CONSTRAINT fk_company_email_company FOREIGN KEY (CompanyId) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
