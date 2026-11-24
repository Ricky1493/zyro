DROP PROCEDURE IF EXISTS sp_SaveCompany;

DELIMITER //

CREATE PROCEDURE sp_SaveCompany(
    IN p_id             INT UNSIGNED,
    IN p_company_name   VARCHAR(200),
    IN p_company_code   VARCHAR(50),
    IN p_contact_person VARCHAR(150),
    IN p_email          VARCHAR(200),
    IN p_mobile         VARCHAR(20),
    IN p_address        TEXT,
    IN p_logo_url       VARCHAR(500),
    IN p_theme_color    VARCHAR(10),
    IN p_website_url    VARCHAR(300),
    IN p_status         VARCHAR(20)
)
BEGIN
    DECLARE v_new_id INT UNSIGNED;
    
    IF p_id = 0 OR p_id IS NULL THEN
        INSERT INTO companies (company_name, company_code, contact_person, email, mobile, address, logo_url, theme_color, website_url, status)
        VALUES (p_company_name, p_company_code, p_contact_person, p_email, p_mobile, p_address, p_logo_url, p_theme_color, p_website_url, p_status);
        SET v_new_id = LAST_INSERT_ID();
        
        INSERT INTO company_branding (company_id, theme_color, logo_url)
        VALUES (v_new_id, p_theme_color, p_logo_url);
        
        SELECT v_new_id AS new_id;
    ELSE
        UPDATE companies
        SET    company_name   = p_company_name,
               company_code   = p_company_code,
               contact_person = p_contact_person,
               email          = p_email,
               mobile         = p_mobile,
               address        = p_address,
               logo_url       = COALESCE(NULLIF(p_logo_url,''), logo_url),
               theme_color    = p_theme_color,
               website_url    = p_website_url,
               status         = p_status
        WHERE  id = p_id;
        
        -- Keep branding table in sync
        IF EXISTS (SELECT 1 FROM company_branding WHERE company_id = p_id) THEN
            UPDATE company_branding
            SET theme_color = p_theme_color,
                logo_url    = COALESCE(NULLIF(p_logo_url,''), logo_url)
            WHERE company_id = p_id;
        ELSE
            INSERT INTO company_branding (company_id, theme_color, logo_url)
            VALUES (p_id, p_theme_color, p_logo_url);
        END IF;
        
        SELECT p_id AS new_id;
    END IF;
END //

DELIMITER ;

UPDATE company_branding b
JOIN companies c ON b.company_id = c.id
SET b.theme_color = c.theme_color;
