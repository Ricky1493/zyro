-- 1. Alter commerce_config table
ALTER TABLE commerce_config
  -- Website Settings
  ADD COLUMN web_name VARCHAR(255) NULL,
  ADD COLUMN web_url VARCHAR(255) NULL,
  ADD COLUMN web_support_email VARCHAR(255) NULL,
  ADD COLUMN web_support_mobile VARCHAR(50) NULL,
  ADD COLUMN web_footer_text TEXT NULL,
  ADD COLUMN web_status TINYINT(1) DEFAULT 1,
  
  -- CRM Integration (Defaults)
  ADD COLUMN crm_default_lead_source VARCHAR(100) NULL,
  ADD COLUMN crm_default_lead_owner INT UNSIGNED NULL,

  -- Dealer Settings
  ADD COLUMN dlr_dealer_registration TINYINT(1) DEFAULT 0,

  -- Catalog Settings
  ADD COLUMN cat_show_price TINYINT(1) DEFAULT 1,
  ADD COLUMN cat_show_stock TINYINT(1) DEFAULT 1,
  ADD COLUMN cat_show_dealer_price TINYINT(1) DEFAULT 0,
  ADD COLUMN cat_show_documents TINYINT(1) DEFAULT 1,
  ADD COLUMN cat_show_videos TINYINT(1) DEFAULT 1,
  ADD COLUMN cat_show_related TINYINT(1) DEFAULT 1,

  -- SEO Settings
  ADD COLUMN seo_meta_title TEXT NULL,
  ADD COLUMN seo_meta_description TEXT NULL,
  ADD COLUMN seo_meta_keywords TEXT NULL,
  ADD COLUMN seo_google_analytics TEXT NULL,
  ADD COLUMN seo_google_tag_manager TEXT NULL,
  ADD COLUMN seo_facebook_pixel TEXT NULL,
  ADD COLUMN seo_canonical_url VARCHAR(500) NULL,

  -- WhatsApp Settings
  ADD COLUMN wa_number VARCHAR(50) NULL,
  ADD COLUMN wa_order_notif TINYINT(1) DEFAULT 0,
  ADD COLUMN wa_enquiry_notif TINYINT(1) DEFAULT 0,
  ADD COLUMN wa_otp_notif TINYINT(1) DEFAULT 0;

-- 2. Alter company_branding
ALTER TABLE company_branding
  ADD COLUMN primary_color VARCHAR(20) DEFAULT '#1976d2',
  ADD COLUMN secondary_color VARCHAR(20) DEFAULT '#dc004e',
  ADD COLUMN header_style VARCHAR(50) DEFAULT 'default',
  ADD COLUMN footer_style VARCHAR(50) DEFAULT 'default';

-- 3. Create payment_gateways
CREATE TABLE IF NOT EXISTS payment_gateways (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_id INT UNSIGNED NOT NULL,
  gateway_name VARCHAR(100) NOT NULL,
  merchant_id VARCHAR(255) NULL,
  api_key VARCHAR(500) NULL,
  api_secret VARCHAR(500) NULL,
  webhook_url VARCHAR(500) NULL,
  environment VARCHAR(50) NOT NULL DEFAULT 'sandbox',
  priority INT DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT fk_pg_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Create email_settings
CREATE TABLE IF NOT EXISTS email_settings (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_id INT UNSIGNED NOT NULL,
  api_username VARCHAR(255) NULL,
  api_password VARCHAR(255) NULL,
  base_url VARCHAR(500) NULL,
  sender_id VARCHAR(100) NULL,
  display_name VARCHAR(200) NULL,
  reply_to_email VARCHAR(200) NULL,
  email_enabled TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_es_company (company_id),
  CONSTRAINT fk_es_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Create social_media_links
CREATE TABLE IF NOT EXISTS social_media_links (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  company_id INT UNSIGNED NOT NULL,
  platform VARCHAR(100) NOT NULL,
  url VARCHAR(500) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_sml_company_platform (company_id, platform),
  CONSTRAINT fk_sml_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
