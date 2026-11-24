-- ============================================================
-- Update sp_Crm_Lead_GetById to include Notes and Documents
-- Run after 41_crm_notes_documents.sql
-- ============================================================

DELIMITER //

DROP PROCEDURE IF EXISTS sp_Crm_Lead_GetById;
CREATE PROCEDURE sp_Crm_Lead_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id         INT UNSIGNED
)
BEGIN
    -- Result set 1: Lead
    SELECT
        l.id, l.company_id, l.lead_code, l.lead_name, l.designation, l.company_name,
        l.contact_person, l.mobile, l.alternate_mobile, l.email, l.industry, l.website,
        l.address, l.city, l.state, l.requirement, l.source, l.status,
        l.assigned_employee_id, l.remarks, l.created_by, l.created_at, l.updated_by, l.updated_at,
        CONCAT(cu.first_name, ' ', cu.last_name) AS assigned_employee_name,
        CONCAT(cb.first_name, ' ', cb.last_name) AS created_by_name,
        (
            SELECT MAX(f.next_followup_date)
            FROM crm_lead_followups f
            WHERE f.lead_id = l.id AND f.company_id = l.company_id
        ) AS next_follow_up_date
    FROM crm_leads l
    LEFT JOIN company_users cu ON cu.id = l.assigned_employee_id
    LEFT JOIN company_users cb ON cb.id = l.created_by
    WHERE l.id = p_id AND l.company_id = p_company_id;

    -- Result set 2: Follow-ups
    SELECT
        f.id, f.company_id, f.lead_id, f.followup_type AS follow_up_type,
        f.followup_date AS follow_up_date, f.next_followup_date AS next_follow_up_date,
        f.remarks, f.created_by, f.created_at,
        CONCAT(cu.first_name, ' ', cu.last_name) AS created_by_name
    FROM crm_lead_followups f
    LEFT JOIN company_users cu ON cu.id = f.created_by
    WHERE f.lead_id = p_id AND f.company_id = p_company_id
    ORDER BY f.followup_date DESC;

    -- Result set 3: Timeline
    SELECT
        t.id, t.company_id, t.lead_id, t.action_type, t.old_value, t.new_value,
        t.description, t.created_by, t.created_at,
        CONCAT(cu.first_name, ' ', cu.last_name) AS created_by_name
    FROM crm_lead_timeline t
    LEFT JOIN company_users cu ON cu.id = t.created_by
    WHERE t.lead_id = p_id AND t.company_id = p_company_id
    ORDER BY t.created_at DESC;

    -- Result set 4: Notes
    SELECT
        n.id, n.company_id, n.lead_id, n.note, n.created_by, n.created_at,
        CONCAT(cu.first_name, ' ', cu.last_name) AS created_by_name
    FROM crm_lead_notes n
    LEFT JOIN company_users cu ON cu.id = n.created_by
    WHERE n.company_id = p_company_id AND n.lead_id = p_id
    ORDER BY n.created_at DESC;

    -- Result set 5: Documents
    SELECT
        d.id, d.company_id, d.lead_id, d.file_name, d.file_url, d.file_type,
        d.file_size, d.uploaded_by, d.created_at,
        CONCAT(cu.first_name, ' ', cu.last_name) AS uploaded_by_name
    FROM crm_lead_documents d
    LEFT JOIN company_users cu ON cu.id = d.uploaded_by
    WHERE d.company_id = p_company_id AND d.lead_id = p_id
    ORDER BY d.created_at DESC;
END //

DELIMITER ;
