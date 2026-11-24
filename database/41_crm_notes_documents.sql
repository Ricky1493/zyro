-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Migration 41 -- Lead Notes & Documents
-- ============================================================

CREATE TABLE IF NOT EXISTS crm_lead_notes (
    id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id  INT UNSIGNED NOT NULL,
    lead_id     INT UNSIGNED NOT NULL,
    note        TEXT NOT NULL,
    created_by  INT UNSIGNED,
    created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_lead_note (company_id, lead_id)
);

CREATE TABLE IF NOT EXISTS crm_lead_documents (
    id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id    INT UNSIGNED NOT NULL,
    lead_id       INT UNSIGNED NOT NULL,
    file_name     VARCHAR(255) NOT NULL,
    file_url      VARCHAR(500) NOT NULL,
    file_type     VARCHAR(50),
    file_size     INT,
    uploaded_by   INT UNSIGNED,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_lead_doc (company_id, lead_id)
);

DELIMITER //

DROP PROCEDURE IF EXISTS sp_CrmNote_Save //
CREATE PROCEDURE sp_CrmNote_Save(
    IN p_company_id  INT UNSIGNED,
    IN p_lead_id     INT UNSIGNED,
    IN p_note        TEXT,
    IN p_user_id     INT UNSIGNED,
    OUT p_new_id     INT UNSIGNED,
    OUT p_error      VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    INSERT INTO crm_lead_notes (company_id, lead_id, note, created_by)
    VALUES (p_company_id, p_lead_id, p_note, p_user_id);
    SET p_new_id = LAST_INSERT_ID();
END //

DROP PROCEDURE IF EXISTS sp_CrmNote_Delete //
CREATE PROCEDURE sp_CrmNote_Delete(
    IN p_company_id  INT UNSIGNED,
    IN p_note_id     INT UNSIGNED,
    OUT p_error      VARCHAR(255)
)
BEGIN
    DECLARE v_rows INT DEFAULT 0;
    SET p_error = NULL;
    DELETE FROM crm_lead_notes WHERE id = p_note_id AND company_id = p_company_id;
    SET v_rows = ROW_COUNT();
    IF v_rows = 0 THEN
        SET p_error = 'Note not found.';
    END IF;
END //

DROP PROCEDURE IF EXISTS sp_CrmDoc_Delete //
CREATE PROCEDURE sp_CrmDoc_Delete(
    IN p_company_id  INT UNSIGNED,
    IN p_doc_id      INT UNSIGNED,
    OUT p_error      VARCHAR(255)
)
BEGIN
    DECLARE v_rows INT DEFAULT 0;
    SET p_error = NULL;
    DELETE FROM crm_lead_documents WHERE id = p_doc_id AND company_id = p_company_id;
    SET v_rows = ROW_COUNT();
    IF v_rows = 0 THEN
        SET p_error = 'Document not found.';
    END IF;
END //

DELIMITER ;
