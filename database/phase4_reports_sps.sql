DELIMITER $$

-- =============================================
-- Reports
-- =============================================
DROP PROCEDURE IF EXISTS `sp_Commerce_Customer_Report`$$
CREATE PROCEDURE `sp_Commerce_Customer_Report`(
    IN p_company_id INT,
    IN p_status VARCHAR(50),
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT 
        customer_code, customer_name, contact_person, mobile, email, 
        gst_number, pan_number, status, created_at, source
    FROM customers
    WHERE company_id = p_company_id
      AND (p_status IS NULL OR p_status = '' OR status = p_status)
      AND (p_from_date IS NULL OR created_at >= p_from_date)
      AND (p_to_date IS NULL OR created_at <= CONCAT(p_to_date, ' 23:59:59'))
      AND is_deleted = 0
    ORDER BY customer_name;
END$$

DROP PROCEDURE IF EXISTS `sp_Commerce_Dealer_Report`$$
CREATE PROCEDURE `sp_Commerce_Dealer_Report`(
    IN p_company_id INT,
    IN p_status VARCHAR(50),
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT 
        d.dealer_code, d.dealer_name, d.contact_person, d.mobile, d.email, 
        d.gst_number, d.pan_number, d.status, d.created_at, d.source,
        dc.credit_limit, dc.available_credit, dc.outstanding_amount
    FROM dealers d
    LEFT JOIN dealer_credit dc ON d.id = dc.dealer_id AND d.company_id = dc.company_id
    WHERE d.company_id = p_company_id
      AND (p_status IS NULL OR p_status = '' OR d.status = p_status)
      AND (p_from_date IS NULL OR d.created_at >= p_from_date)
      AND (p_to_date IS NULL OR d.created_at <= CONCAT(p_to_date, ' 23:59:59'))
      AND d.is_deleted = 0
    ORDER BY d.dealer_name;
END$$

DROP PROCEDURE IF EXISTS `sp_Commerce_Outstanding_Report`$$
CREATE PROCEDURE `sp_Commerce_Outstanding_Report`(
    IN p_company_id INT
)
BEGIN
    SELECT 
        d.dealer_code, d.dealer_name, d.mobile, d.email,
        dc.credit_limit, dc.available_credit, dc.outstanding_amount, dc.overdue_amount, dc.last_payment_date
    FROM dealers d
    INNER JOIN dealer_credit dc ON d.id = dc.dealer_id AND d.company_id = dc.company_id
    WHERE d.company_id = p_company_id
      AND dc.outstanding_amount > 0
      AND d.is_deleted = 0
    ORDER BY dc.outstanding_amount DESC;
END$$

DELIMITER ;
