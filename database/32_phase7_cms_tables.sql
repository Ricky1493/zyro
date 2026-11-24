-- Phase 7.2 CMS Management Tables

-- 1. Homepage Management
CREATE TABLE IF NOT EXISTS cms_homepage_sections (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    section_type VARCHAR(50) NOT NULL, -- e.g., 'Hero', 'BannerSlider', 'FeaturedCategories', 'FeaturedProducts', 'WhyChooseUs', 'Testimonials', 'FAQ', 'Contact'
    is_enabled TINYINT(1) DEFAULT 1,
    sort_order INT DEFAULT 0,
    title VARCHAR(255),
    subtitle TEXT,
    content TEXT,
    background_image VARCHAR(500),
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY (company_id, section_type)
);

-- 2. Banner Management
CREATE TABLE IF NOT EXISTS cms_banners (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    banner_type VARCHAR(50) NOT NULL, -- e.g., 'Homepage Banner', 'Category Banner', 'Offer Banner', 'Dealer Banner', 'Customer Banner'
    title VARCHAR(255),
    subtitle TEXT,
    image_url VARCHAR(500) NOT NULL,
    button_text VARCHAR(100),
    button_url VARCHAR(500),
    sort_order INT DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 3. Static Pages
CREATE TABLE IF NOT EXISTS cms_pages (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    content LONGTEXT,
    meta_title VARCHAR(255),
    meta_description TEXT,
    is_active TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY (company_id, slug)
);

-- 4. Blog Categories
CREATE TABLE IF NOT EXISTS cms_blog_categories (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    category_name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    is_active TINYINT(1) DEFAULT 1,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY (company_id, slug)
);

-- 5. Blog Posts
CREATE TABLE IF NOT EXISTS cms_blog_posts (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    category_id INT NULL,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL,
    short_description TEXT,
    content LONGTEXT,
    feature_image_url VARCHAR(500),
    tags VARCHAR(500), -- Comma separated tags
    meta_title VARCHAR(255),
    meta_description TEXT,
    published_date DATETIME,
    is_active TINYINT(1) DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES cms_blog_categories(id) ON DELETE SET NULL,
    UNIQUE KEY (company_id, slug)
);

-- 6. Testimonials
CREATE TABLE IF NOT EXISTS cms_testimonials (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    customer_name VARCHAR(255) NOT NULL,
    designation VARCHAR(255),
    company_name VARCHAR(255),
    photo_url VARCHAR(500),
    testimonial_text TEXT NOT NULL,
    sort_order INT DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 7. FAQs
CREATE TABLE IF NOT EXISTS cms_faqs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    category VARCHAR(100),
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    sort_order INT DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);

-- 8. Media Library
CREATE TABLE IF NOT EXISTS cms_media_library (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_url VARCHAR(500) NOT NULL,
    file_type VARCHAR(50) NOT NULL, -- 'JPG', 'PNG', 'WEBP', 'PDF', 'DOC', 'DOCX', 'MP4'
    folder_name VARCHAR(100) DEFAULT 'General',
    size_bytes BIGINT,
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
);
