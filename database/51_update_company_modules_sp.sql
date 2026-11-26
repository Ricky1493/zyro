USE admin_zyro;

DROP PROCEDURE IF EXISTS sp_GetCompanyModules;
DELIMITER $$
CREATE PROCEDURE sp_GetCompanyModules(IN p_company_id INT UNSIGNED)
BEGIN
    SELECT id, company_id, crm_enabled, commerce_enabled, static_website_enabled,
           sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled,
           billing_enabled, field_sales_enabled, inventory_enabled, updated_at
    FROM   company_modules
    WHERE  company_id = p_company_id
    LIMIT  1;
END$$

DROP PROCEDURE IF EXISTS sp_SaveCompanyModules$$
CREATE PROCEDURE sp_SaveCompanyModules(
    IN p_company_id               INT UNSIGNED,
    IN p_crm_enabled              TINYINT(1),
    IN p_commerce_enabled         TINYINT(1),
    IN p_static_website_enabled   TINYINT(1),
    IN p_sa_enquiry_enabled       TINYINT(1),
    IN p_sa_customer_login_enabled TINYINT(1),
    IN p_sa_dealer_login_enabled  TINYINT(1),
    IN p_billing_enabled          TINYINT(1),
    IN p_field_sales_enabled      TINYINT(1),
    IN p_inventory_enabled        TINYINT(1)
)
BEGIN
    INSERT INTO company_modules (
        company_id, crm_enabled, commerce_enabled, static_website_enabled,
        sa_enquiry_enabled, sa_customer_login_enabled, sa_dealer_login_enabled,
        billing_enabled, field_sales_enabled, inventory_enabled
    ) VALUES (
        p_company_id, p_crm_enabled, p_commerce_enabled, COALESCE(p_static_website_enabled, 1),
        p_sa_enquiry_enabled, p_sa_customer_login_enabled, p_sa_dealer_login_enabled,
        COALESCE(p_billing_enabled, 1), COALESCE(p_field_sales_enabled, 1), COALESCE(p_inventory_enabled, 1)
    )
    ON DUPLICATE KEY UPDATE
        crm_enabled                = p_crm_enabled,
        commerce_enabled           = p_commerce_enabled,
        static_website_enabled     = COALESCE(p_static_website_enabled, static_website_enabled),
        sa_enquiry_enabled         = p_sa_enquiry_enabled,
        sa_customer_login_enabled  = p_sa_customer_login_enabled,
        sa_dealer_login_enabled    = p_sa_dealer_login_enabled,
        billing_enabled            = COALESCE(p_billing_enabled, billing_enabled),
        field_sales_enabled        = COALESCE(p_field_sales_enabled, field_sales_enabled),
        inventory_enabled          = COALESCE(p_inventory_enabled, inventory_enabled);
END$$
DELIMITER ;
