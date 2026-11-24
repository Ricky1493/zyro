CREATE TABLE IF NOT EXISTS cms_footer_settings (
    company_id INT UNSIGNED PRIMARY KEY,
    footer_description TEXT,
    copyright_text VARCHAR(255),
    address VARCHAR(500),
    email VARCHAR(255),
    phone VARCHAR(50),
    whatsapp VARCHAR(50),
    google_map_url VARCHAR(1000),
    social_facebook VARCHAR(500),
    social_twitter VARCHAR(500),
    social_instagram VARCHAR(500),
    social_linkedin VARCHAR(500),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);
