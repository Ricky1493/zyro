DELIMITER $$

-- ==============================================================================
-- 1. OUTSTANDING TRACKING
-- ==============================================================================

DROP PROCEDURE IF EXISTS `sp_outstanding_report`$$
CREATE PROCEDURE `sp_outstanding_report`(
    IN p_company_id INT
)
BEGIN
    SELECT 
        d.id AS DealerId,
        d.dealer_code AS DealerCode,
        d.dealer_name AS DealerName,
        d.contact_person AS ContactPerson,
        d.mobile AS Mobile,
        dc.credit_limit AS CreditLimit,
        dc.available_credit AS AvailableCredit,
        dc.outstanding_amount AS OutstandingAmount,
        dc.overdue_amount AS OverdueAmount,
        dc.last_payment_date AS LastPaymentDate,
        NULL AS LastOrderDate, -- Will be filled in Phase 5
        DATEDIFF(CURRENT_DATE, dc.last_payment_date) AS AgeingDays,
        CASE 
            WHEN dc.overdue_amount > 0 THEN 'Overdue'
            WHEN dc.outstanding_amount >= dc.credit_limit THEN 'Credit Hold'
            WHEN dc.outstanding_amount >= (dc.credit_limit * 0.9) THEN 'Near Limit'
            ELSE 'Good Standing'
        END AS Status
    FROM dealers d
    LEFT JOIN dealer_credit dc ON d.id = dc.dealer_id
    WHERE d.company_id = p_company_id AND d.is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_outstanding_summary`$$
CREATE PROCEDURE `sp_dealer_outstanding_summary`(
    IN p_company_id INT
)
BEGIN
    SELECT 
        SUM(outstanding_amount) AS TotalOutstanding,
        SUM(overdue_amount) AS TotalOverdue
    FROM dealer_credit 
    WHERE company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_outstanding_detail`$$
CREATE PROCEDURE `sp_dealer_outstanding_detail`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT 
        d.id AS DealerId,
        d.dealer_code AS DealerCode,
        d.dealer_name AS DealerName,
        d.contact_person AS ContactPerson,
        dc.credit_limit AS CreditLimit,
        dc.available_credit AS AvailableCredit,
        dc.outstanding_amount AS OutstandingAmount,
        dc.overdue_amount AS OverdueAmount,
        dc.last_payment_date AS LastPaymentDate,
        DATEDIFF(CURRENT_DATE, dc.last_payment_date) AS AgeingDays,
        CASE 
            WHEN dc.overdue_amount > 0 THEN 'Overdue'
            WHEN dc.outstanding_amount >= dc.credit_limit THEN 'Credit Hold'
            WHEN dc.outstanding_amount >= (dc.credit_limit * 0.9) THEN 'Near Limit'
            ELSE 'Good Standing'
        END AS Status
    FROM dealers d
    LEFT JOIN dealer_credit dc ON d.id = dc.dealer_id
    WHERE d.company_id = p_company_id AND d.id = p_dealer_id AND d.is_deleted = 0;
END$$

-- ==============================================================================
-- 2. CUSTOMER & DEALER DASHBOARD
-- ==============================================================================

DROP PROCEDURE IF EXISTS `sp_customer_dealer_dashboard`$$
CREATE PROCEDURE `sp_customer_dealer_dashboard`(
    IN p_company_id INT
)
BEGIN
    SELECT 
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND is_deleted = 0) AS TotalCustomers,
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND status = 'Active' AND is_deleted = 0) AS ActiveCustomers,
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND status = 'Blocked' AND is_deleted = 0) AS BlockedCustomers,
        (SELECT COUNT(*) FROM dealers WHERE company_id = p_company_id AND is_deleted = 0) AS TotalDealers,
        (SELECT COUNT(*) FROM dealers WHERE company_id = p_company_id AND status = 'Active' AND is_deleted = 0) AS ActiveDealers,
        (SELECT COALESCE(SUM(outstanding_amount), 0) FROM dealer_credit WHERE company_id = p_company_id) AS OutstandingAmount,
        (SELECT COALESCE(SUM(overdue_amount), 0) FROM dealer_credit WHERE company_id = p_company_id) AS OverdueAmount,
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND is_deleted = 0 AND MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())) AS NewCustomersThisMonth,
        (SELECT COUNT(*) FROM dealers WHERE company_id = p_company_id AND is_deleted = 0 AND MONTH(created_at) = MONTH(CURRENT_DATE()) AND YEAR(created_at) = YEAR(CURRENT_DATE())) AS NewDealersThisMonth;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_growth_chart`$$
CREATE PROCEDURE `sp_customer_growth_chart`(
    IN p_company_id INT
)
BEGIN
    -- Just a simple 6 month grouping for demonstration
    SELECT DATE_FORMAT(created_at, '%b %Y') AS Month, COUNT(*) AS Count
    FROM customers
    WHERE company_id = p_company_id AND is_deleted = 0
      AND created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
    GROUP BY YEAR(created_at), MONTH(created_at), Month
    ORDER BY YEAR(created_at), MONTH(created_at);
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_growth_chart`$$
CREATE PROCEDURE `sp_dealer_growth_chart`(
    IN p_company_id INT
)
BEGIN
    SELECT DATE_FORMAT(created_at, '%b %Y') AS Month, COUNT(*) AS Count
    FROM dealers
    WHERE company_id = p_company_id AND is_deleted = 0
      AND created_at >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
    GROUP BY YEAR(created_at), MONTH(created_at), Month
    ORDER BY YEAR(created_at), MONTH(created_at);
END$$

DROP PROCEDURE IF EXISTS `sp_outstanding_trend`$$
CREATE PROCEDURE `sp_outstanding_trend`(
    IN p_company_id INT
)
BEGIN
    -- Mocked historical trend data since we don't have historical snapshots yet
    SELECT DATE_FORMAT(CURRENT_DATE(), '%b %Y') AS Month, COALESCE(SUM(outstanding_amount), 0) AS Amount
    FROM dealer_credit WHERE company_id = p_company_id;
END$$

DELIMITER ;
