UPDATE crm_quotations q
JOIN customers c ON q.customer_id = c.id
JOIN crm_leads l ON l.company_id = q.company_id 
  AND (c.customer_code = CONCAT('ACC-', LPAD(l.id, 5, '0')) OR (l.mobile IS NOT NULL AND l.mobile != '' AND c.mobile = l.mobile))
SET q.lead_id = l.id
WHERE q.lead_id IS NULL;
$$
UPDATE crm_quotations q
JOIN crm_deals d ON q.deal_id = d.id
JOIN customers c ON d.customer_id = c.id
JOIN crm_leads l ON l.company_id = q.company_id 
  AND (c.customer_code = CONCAT('ACC-', LPAD(l.id, 5, '0')) OR (l.mobile IS NOT NULL AND l.mobile != '' AND c.mobile = l.mobile))
SET q.lead_id = l.id
WHERE q.lead_id IS NULL;
$$
DROP PROCEDURE IF EXISTS sp_Crm_Lead_GetAll;
$$
CREATE PROCEDURE sp_Crm_Lead_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(50),
    IN p_assigned_employee_id INT UNSIGNED,
    IN p_page INT,
    IN p_page_size INT,
    IN p_source VARCHAR(100),
    IN p_from_date DATETIME,
    IN p_to_date DATETIME
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    
    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_status IS NULL THEN SET p_status = ''; END IF;
    IF p_source IS NULL THEN SET p_source = ''; END IF;
    IF p_assigned_employee_id IS NULL THEN SET p_assigned_employee_id = 0; END IF;

    -- Total Count
    SELECT COUNT(*) AS total_count
    FROM crm_leads
    WHERE company_id = p_company_id
      AND (p_status = '' OR status = p_status)
      AND (p_source = '' OR source = p_source)
      AND (p_from_date IS NULL OR created_at >= p_from_date)
      AND (p_to_date IS NULL OR created_at <= p_to_date)
      AND (p_assigned_employee_id = 0 OR assigned_employee_id = p_assigned_employee_id OR created_by = p_assigned_employee_id)
      AND (lead_name LIKE CONCAT('%', p_search, '%') 
           OR company_name LIKE CONCAT('%', p_search, '%') 
           OR mobile LIKE CONCAT('%', p_search, '%') 
           OR email LIKE CONCAT('%', p_search, '%')
           OR lead_code LIKE CONCAT('%', p_search, '%'));

    -- Items
    SELECT l.*, 
           CONCAT(cu.first_name, ' ', cu.last_name) AS assigned_employee_name,
           (SELECT next_followup_date FROM crm_lead_followups 
            WHERE lead_id = l.id ORDER BY followup_date DESC LIMIT 1) as next_followup_date,
           lq.id AS LatestQuoteId,
           lq.quote_number AS LatestQuoteNumber,
           lq.revision_number AS LatestQuoteRevision,
           lq.status AS LatestQuoteStatus,
           lq.created_at AS LatestQuoteDate,
           lq.grand_total AS LatestQuoteGrandTotal
    FROM crm_leads l
    LEFT JOIN company_users cu ON l.assigned_employee_id = cu.id
    LEFT JOIN crm_quotations lq ON lq.id = (
        SELECT q.id 
        FROM crm_quotations q 
        WHERE q.company_id = l.company_id 
          AND (
              q.lead_id = l.id 
              OR q.customer_id IN (
                  SELECT c.id FROM customers c 
                  WHERE c.company_id = l.company_id 
                    AND (c.customer_code = CONCAT('ACC-', LPAD(l.id, 5, '0')) 
                         OR (l.mobile IS NOT NULL AND l.mobile != '' AND c.mobile = l.mobile))
              )
              OR q.deal_id IN (
                  SELECT d.id FROM crm_deals d 
                  JOIN customers c ON d.customer_id = c.id 
                  WHERE d.company_id = l.company_id 
                    AND (c.customer_code = CONCAT('ACC-', LPAD(l.id, 5, '0')) 
                         OR (l.mobile IS NOT NULL AND l.mobile != '' AND c.mobile = l.mobile))
              )
          )
        ORDER BY q.id DESC 
        LIMIT 1
    )
    WHERE l.company_id = p_company_id
      AND (p_status = '' OR l.status = p_status)
      AND (p_source = '' OR l.source = p_source)
      AND (p_from_date IS NULL OR l.created_at >= p_from_date)
      AND (p_to_date IS NULL OR l.created_at <= p_to_date)
      AND (p_assigned_employee_id = 0 OR l.assigned_employee_id = p_assigned_employee_id OR l.created_by = p_assigned_employee_id)
      AND (l.lead_name LIKE CONCAT('%', p_search, '%') 
           OR l.company_name LIKE CONCAT('%', p_search, '%') 
           OR l.mobile LIKE CONCAT('%', p_search, '%') 
           OR l.email LIKE CONCAT('%', p_search, '%')
           OR l.lead_code LIKE CONCAT('%', p_search, '%'))
    ORDER BY l.created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END;
$$
