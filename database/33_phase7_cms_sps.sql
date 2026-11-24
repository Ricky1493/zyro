-- Phase 7.2 CMS Stored Procedures

-- ==========================================
-- 1. Homepage Management
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_homepage_section_save;
CREATE PROCEDURE sp_cms_homepage_section_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_section_type VARCHAR(50),
    IN p_is_enabled TINYINT(1),
    IN p_sort_order INT,
    IN p_title VARCHAR(255),
    IN p_subtitle TEXT,
    IN p_content TEXT,
    IN p_background_image VARCHAR(500)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_homepage_sections SET
            is_enabled = p_is_enabled,
            sort_order = p_sort_order,
            title = p_title,
            subtitle = p_subtitle,
            content = p_content,
            background_image = p_background_image
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_homepage_sections (
            company_id, section_type, is_enabled, sort_order, title, subtitle, content, background_image
        ) VALUES (
            p_company_id, p_section_type, p_is_enabled, p_sort_order, p_title, p_subtitle, p_content, p_background_image
        ) ON DUPLICATE KEY UPDATE
            is_enabled = p_is_enabled,
            sort_order = p_sort_order,
            title = p_title,
            subtitle = p_subtitle,
            content = p_content,
            background_image = p_background_image;
            
        SELECT id AS new_id FROM cms_homepage_sections WHERE company_id = p_company_id AND section_type = p_section_type;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_homepage_section_list;
CREATE PROCEDURE sp_cms_homepage_section_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_homepage_sections WHERE company_id = p_company_id ORDER BY sort_order ASC;
END;

-- ==========================================
-- 2. Banner Management
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_banner_save;
CREATE PROCEDURE sp_cms_banner_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_banner_type VARCHAR(50),
    IN p_title VARCHAR(255),
    IN p_subtitle TEXT,
    IN p_image_url VARCHAR(500),
    IN p_button_text VARCHAR(100),
    IN p_button_url VARCHAR(500),
    IN p_sort_order INT,
    IN p_is_active TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_banners SET
            banner_type = p_banner_type,
            title = p_title,
            subtitle = p_subtitle,
            image_url = p_image_url,
            button_text = p_button_text,
            button_url = p_button_url,
            sort_order = p_sort_order,
            is_active = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_banners (
            company_id, banner_type, title, subtitle, image_url, button_text, button_url, sort_order, is_active
        ) VALUES (
            p_company_id, p_banner_type, p_title, p_subtitle, p_image_url, p_button_text, p_button_url, p_sort_order, p_is_active
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_banner_list;
CREATE PROCEDURE sp_cms_banner_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_banners WHERE company_id = p_company_id ORDER BY banner_type ASC, sort_order ASC;
END;

DROP PROCEDURE IF EXISTS sp_cms_banner_delete;
CREATE PROCEDURE sp_cms_banner_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_banners WHERE id = p_id AND company_id = p_company_id;
END;


-- ==========================================
-- 3. Static Pages
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_page_save;
CREATE PROCEDURE sp_cms_page_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_title VARCHAR(255),
    IN p_slug VARCHAR(255),
    IN p_content LONGTEXT,
    IN p_meta_title VARCHAR(255),
    IN p_meta_description TEXT,
    IN p_is_active TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_pages SET
            title = p_title,
            slug = p_slug,
            content = p_content,
            meta_title = p_meta_title,
            meta_description = p_meta_description,
            is_active = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_pages (
            company_id, title, slug, content, meta_title, meta_description, is_active
        ) VALUES (
            p_company_id, p_title, p_slug, p_content, p_meta_title, p_meta_description, p_is_active
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_page_list;
CREATE PROCEDURE sp_cms_page_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_pages WHERE company_id = p_company_id ORDER BY created_at DESC;
END;

DROP PROCEDURE IF EXISTS sp_cms_page_delete;
CREATE PROCEDURE sp_cms_page_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_pages WHERE id = p_id AND company_id = p_company_id;
END;


-- ==========================================
-- 4. Blog Management
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_blog_category_save;
CREATE PROCEDURE sp_cms_blog_category_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_category_name VARCHAR(255),
    IN p_slug VARCHAR(255),
    IN p_is_active TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_blog_categories SET
            category_name = p_category_name,
            slug = p_slug,
            is_active = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_blog_categories (
            company_id, category_name, slug, is_active
        ) VALUES (
            p_company_id, p_category_name, p_slug, p_is_active
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_blog_category_list;
CREATE PROCEDURE sp_cms_blog_category_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_blog_categories WHERE company_id = p_company_id ORDER BY category_name ASC;
END;

DROP PROCEDURE IF EXISTS sp_cms_blog_post_save;
CREATE PROCEDURE sp_cms_blog_post_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_category_id INT,
    IN p_title VARCHAR(255),
    IN p_slug VARCHAR(255),
    IN p_short_description TEXT,
    IN p_content LONGTEXT,
    IN p_feature_image_url VARCHAR(500),
    IN p_tags VARCHAR(500),
    IN p_meta_title VARCHAR(255),
    IN p_meta_description TEXT,
    IN p_published_date DATETIME,
    IN p_is_active TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_blog_posts SET
            category_id = p_category_id,
            title = p_title,
            slug = p_slug,
            short_description = p_short_description,
            content = p_content,
            feature_image_url = p_feature_image_url,
            tags = p_tags,
            meta_title = p_meta_title,
            meta_description = p_meta_description,
            published_date = p_published_date,
            is_active = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_blog_posts (
            company_id, category_id, title, slug, short_description, content, feature_image_url, tags, meta_title, meta_description, published_date, is_active
        ) VALUES (
            p_company_id, p_category_id, p_title, p_slug, p_short_description, p_content, p_feature_image_url, p_tags, p_meta_title, p_meta_description, p_published_date, p_is_active
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_blog_post_list;
CREATE PROCEDURE sp_cms_blog_post_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT p.*, c.category_name 
    FROM cms_blog_posts p
    LEFT JOIN cms_blog_categories c ON p.category_id = c.id
    WHERE p.company_id = p_company_id
    ORDER BY p.published_date DESC, p.created_at DESC;
END;

DROP PROCEDURE IF EXISTS sp_cms_blog_post_delete;
CREATE PROCEDURE sp_cms_blog_post_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_blog_posts WHERE id = p_id AND company_id = p_company_id;
END;

DROP PROCEDURE IF EXISTS sp_cms_blog_category_delete;
CREATE PROCEDURE sp_cms_blog_category_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_blog_categories WHERE id = p_id AND company_id = p_company_id;
END;

-- ==========================================
-- 5. Testimonials
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_testimonial_save;
CREATE PROCEDURE sp_cms_testimonial_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_customer_name VARCHAR(255),
    IN p_designation VARCHAR(255),
    IN p_company_name VARCHAR(255),
    IN p_photo_url VARCHAR(500),
    IN p_testimonial_text TEXT,
    IN p_sort_order INT,
    IN p_is_active TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_testimonials SET
            customer_name = p_customer_name,
            designation = p_designation,
            company_name = p_company_name,
            photo_url = p_photo_url,
            testimonial_text = p_testimonial_text,
            sort_order = p_sort_order,
            is_active = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_testimonials (
            company_id, customer_name, designation, company_name, photo_url, testimonial_text, sort_order, is_active
        ) VALUES (
            p_company_id, p_customer_name, p_designation, p_company_name, p_photo_url, p_testimonial_text, p_sort_order, p_is_active
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_testimonial_list;
CREATE PROCEDURE sp_cms_testimonial_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_testimonials WHERE company_id = p_company_id ORDER BY sort_order ASC;
END;

DROP PROCEDURE IF EXISTS sp_cms_testimonial_delete;
CREATE PROCEDURE sp_cms_testimonial_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_testimonials WHERE id = p_id AND company_id = p_company_id;
END;


-- ==========================================
-- 6. FAQs
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_faq_save;
CREATE PROCEDURE sp_cms_faq_save(
    IN p_id INT,
    IN p_company_id INT UNSIGNED,
    IN p_category VARCHAR(100),
    IN p_question TEXT,
    IN p_answer TEXT,
    IN p_sort_order INT,
    IN p_is_active TINYINT(1)
)
BEGIN
    IF p_id > 0 THEN
        UPDATE cms_faqs SET
            category = p_category,
            question = p_question,
            answer = p_answer,
            sort_order = p_sort_order,
            is_active = p_is_active
        WHERE id = p_id AND company_id = p_company_id;
        SELECT p_id AS new_id;
    ELSE
        INSERT INTO cms_faqs (
            company_id, category, question, answer, sort_order, is_active
        ) VALUES (
            p_company_id, p_category, p_question, p_answer, p_sort_order, p_is_active
        );
        SELECT LAST_INSERT_ID() AS new_id;
    END IF;
END;

DROP PROCEDURE IF EXISTS sp_cms_faq_list;
CREATE PROCEDURE sp_cms_faq_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_faqs WHERE company_id = p_company_id ORDER BY category ASC, sort_order ASC;
END;

DROP PROCEDURE IF EXISTS sp_cms_faq_delete;
CREATE PROCEDURE sp_cms_faq_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_faqs WHERE id = p_id AND company_id = p_company_id;
END;


-- ==========================================
-- 7. Media Library
-- ==========================================

DROP PROCEDURE IF EXISTS sp_cms_media_save;
CREATE PROCEDURE sp_cms_media_save(
    IN p_company_id INT UNSIGNED,
    IN p_file_name VARCHAR(255),
    IN p_file_url VARCHAR(500),
    IN p_file_type VARCHAR(50),
    IN p_folder_name VARCHAR(100),
    IN p_size_bytes BIGINT
)
BEGIN
    INSERT INTO cms_media_library (
        company_id, file_name, file_url, file_type, folder_name, size_bytes
    ) VALUES (
        p_company_id, p_file_name, p_file_url, p_file_type, p_folder_name, p_size_bytes
    );
    SELECT LAST_INSERT_ID() AS new_id;
END;

DROP PROCEDURE IF EXISTS sp_cms_media_list;
CREATE PROCEDURE sp_cms_media_list(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT * FROM cms_media_library WHERE company_id = p_company_id ORDER BY uploaded_at DESC;
END;

DROP PROCEDURE IF EXISTS sp_cms_media_delete;
CREATE PROCEDURE sp_cms_media_delete(IN p_id INT, IN p_company_id INT UNSIGNED)
BEGIN
    DELETE FROM cms_media_library WHERE id = p_id AND company_id = p_company_id;
END;
