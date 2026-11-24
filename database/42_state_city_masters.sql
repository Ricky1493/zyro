-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 2 — State and City Masters
-- ============================================================

CREATE TABLE IF NOT EXISTS company_states (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED NOT NULL,
    state_name      VARCHAR(100) NOT NULL,
    is_active       TINYINT(1) DEFAULT 1,
    PRIMARY KEY (id),
    INDEX idx_company_states (company_id)
);

CREATE TABLE IF NOT EXISTS company_cities (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED NOT NULL,
    state_id        INT UNSIGNED NOT NULL,
    city_name       VARCHAR(100) NOT NULL,
    is_active       TINYINT(1) DEFAULT 1,
    PRIMARY KEY (id),
    INDEX idx_company_cities_state (state_id),
    INDEX idx_company_cities_company (company_id),
    FOREIGN KEY (state_id) REFERENCES company_states(id) ON DELETE CASCADE
);

DELIMITER //

-- SP: sp_State_Save
DROP PROCEDURE IF EXISTS sp_State_Save //
CREATE PROCEDURE sp_State_Save(
    IN p_id             INT UNSIGNED,
    IN p_company_id     INT UNSIGNED,
    IN p_state_name     VARCHAR(100),
    IN p_is_active      TINYINT(1),
    OUT p_new_id        INT UNSIGNED,
    OUT p_error         VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    
    IF p_id > 0 THEN
        UPDATE company_states 
        SET state_name = p_state_name, is_active = p_is_active 
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    ELSE
        INSERT INTO company_states (company_id, state_name, is_active)
        VALUES (p_company_id, p_state_name, p_is_active);
        SET p_new_id = LAST_INSERT_ID();
    END IF;
END //

-- SP: sp_State_GetAll
DROP PROCEDURE IF EXISTS sp_State_GetAll //
CREATE PROCEDURE sp_State_GetAll(
    IN p_company_id INT UNSIGNED
)
BEGIN
    SELECT id, company_id, state_name, is_active 
    FROM company_states 
    WHERE company_id = p_company_id;
END //

-- SP: sp_State_Delete
DROP PROCEDURE IF EXISTS sp_State_Delete //
CREATE PROCEDURE sp_State_Delete(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    DELETE FROM company_states WHERE id = p_id AND company_id = p_company_id;
END //

-- SP: sp_City_Save
DROP PROCEDURE IF EXISTS sp_City_Save //
CREATE PROCEDURE sp_City_Save(
    IN p_id             INT UNSIGNED,
    IN p_company_id     INT UNSIGNED,
    IN p_state_id       INT UNSIGNED,
    IN p_city_name      VARCHAR(100),
    IN p_is_active      TINYINT(1),
    OUT p_new_id        INT UNSIGNED,
    OUT p_error         VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    
    IF p_id > 0 THEN
        UPDATE company_cities 
        SET state_id = p_state_id, city_name = p_city_name, is_active = p_is_active 
        WHERE id = p_id AND company_id = p_company_id;
        SET p_new_id = p_id;
    ELSE
        INSERT INTO company_cities (company_id, state_id, city_name, is_active)
        VALUES (p_company_id, p_state_id, p_city_name, p_is_active);
        SET p_new_id = LAST_INSERT_ID();
    END IF;
END //

-- SP: sp_City_GetAll
DROP PROCEDURE IF EXISTS sp_City_GetAll //
CREATE PROCEDURE sp_City_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_state_id   INT UNSIGNED
)
BEGIN
    SELECT c.id, c.company_id, c.state_id, s.state_name, c.city_name, c.is_active 
    FROM company_cities c
    JOIN company_states s ON c.state_id = s.id
    WHERE c.company_id = p_company_id 
      AND (p_state_id IS NULL OR p_state_id = 0 OR c.state_id = p_state_id);
END //

-- SP: sp_City_Delete
DROP PROCEDURE IF EXISTS sp_City_Delete //
CREATE PROCEDURE sp_City_Delete(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    DELETE FROM company_cities WHERE id = p_id AND company_id = p_company_id;
END //

DELIMITER ;
