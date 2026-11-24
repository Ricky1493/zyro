USE admin_zyro;

DROP PROCEDURE IF EXISTS sp_Visit_Dashboard_KPIs;
$$
CREATE PROCEDURE sp_Visit_Dashboard_KPIs(
    IN p_company_id INT UNSIGNED,
    IN p_employee_id INT UNSIGNED
)
BEGIN
    -- Result Set 1: Summary Metrics
    SELECT
        COUNT(*) AS total_visits,
        COUNT(CASE WHEN DATE(visit_date) = CURDATE() THEN 1 END) AS todays_visits,
        COUNT(CASE WHEN status = 'Completed' THEN 1 END) AS completed_visits,
        COUNT(CASE WHEN status IN ('Planned', 'In Progress') THEN 1 END) AS pending_visits,
        COUNT(CASE WHEN status = 'Missed' THEN 1 END) AS missed_visits
    FROM visits
    WHERE company_id = p_company_id AND is_deleted = 0
      AND (p_employee_id = 0 OR employee_id = p_employee_id);

    -- Result Set 2: Recent Visits
    SELECT v.*, e.full_name AS employee_name
    FROM visits v
    LEFT JOIN company_users e ON v.employee_id = e.id
    WHERE v.company_id = p_company_id AND v.is_deleted = 0
      AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
    ORDER BY v.visit_date DESC, v.visit_time DESC
    LIMIT 5;
END;
$$
