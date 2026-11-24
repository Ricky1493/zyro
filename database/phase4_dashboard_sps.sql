DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_Commerce_Dashboard_Metrics`$$
CREATE PROCEDURE `sp_Commerce_Dashboard_Metrics`(
    IN p_company_id INT
)
BEGIN
    DECLARE v_total_customers INT;
    DECLARE v_active_customers INT;
    DECLARE v_blocked_customers INT;
    DECLARE v_total_dealers INT;
    DECLARE v_active_dealers INT;
    DECLARE v_total_outstanding DECIMAL(18,2);

    -- Customer KPIs
    SELECT COUNT(*) INTO v_total_customers FROM customers WHERE company_id = p_company_id AND is_deleted = 0;
    SELECT COUNT(*) INTO v_active_customers FROM customers WHERE company_id = p_company_id AND status = 'Active' AND is_deleted = 0;
    SELECT COUNT(*) INTO v_blocked_customers FROM customers WHERE company_id = p_company_id AND status = 'Blocked' AND is_deleted = 0;

    -- Dealer KPIs
    SELECT COUNT(*) INTO v_total_dealers FROM dealers WHERE company_id = p_company_id AND is_deleted = 0;
    SELECT COUNT(*) INTO v_active_dealers FROM dealers WHERE company_id = p_company_id AND status = 'Active' AND is_deleted = 0;
    SELECT COALESCE(SUM(outstanding_amount), 0) INTO v_total_outstanding FROM dealer_credit WHERE company_id = p_company_id;

    SELECT 
        v_total_customers AS TotalCustomers,
        v_active_customers AS ActiveCustomers,
        v_blocked_customers AS BlockedCustomers,
        v_total_dealers AS TotalDealers,
        v_active_dealers AS ActiveDealers,
        v_total_outstanding AS TotalOutstanding;
END$$

DELIMITER ;
