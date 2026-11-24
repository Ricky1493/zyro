-- 46_customer_search_and_trending_tables.sql
-- Creates customer search history (for logged-in users) and admin-managed trending searches

CREATE TABLE IF NOT EXISTS customer_search_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    customer_id INT UNSIGNED NOT NULL,
    search_term VARCHAR(255) NOT NULL,
    search_count INT UNSIGNED NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uk_cust_term (company_id, customer_id, search_term),
    INDEX idx_cust_recent (company_id, customer_id, updated_at DESC)
);

CREATE TABLE IF NOT EXISTS cms_search_settings (
    company_id INT UNSIGNED PRIMARY KEY,
    trending_searches TEXT NOT NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO cms_search_settings (company_id, trending_searches) 
VALUES (1, 'Shock Absorbers, Brake Pads, Monoshock, Front Fork, Damper Assembly, Disc Kits')
ON DUPLICATE KEY UPDATE trending_searches = VALUES(trending_searches);
