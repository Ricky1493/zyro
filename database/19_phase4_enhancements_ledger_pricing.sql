-- Alter dealer_pricing to add start_date and end_date
ALTER TABLE dealer_pricing
ADD COLUMN start_date DATE AFTER fixed_price,
ADD COLUMN end_date DATE AFTER start_date;

CREATE TABLE IF NOT EXISTS dealer_pricing_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    dealer_id INT UNSIGNED NOT NULL,
    pricing_type VARCHAR(50), -- Global, Category, Product
    product_id INT UNSIGNED,
    category_id INT UNSIGNED,
    discount_percentage DECIMAL(5,2),
    fixed_price DECIMAL(18,2),
    start_date DATE,
    end_date DATE,
    action_type VARCHAR(50), -- Added, Updated, Deleted
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED
);

DELIMITER $$

-- ==============================================================================
-- 1. DEALER LEDGER
-- ==============================================================================

DROP PROCEDURE IF EXISTS `sp_dealer_ledger_list`$$
CREATE PROCEDURE `sp_dealer_ledger_list`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT 
        id AS LedgerId,
        transaction_date AS TransactionDate,
        transaction_type AS TransactionType,
        reference_no AS ReferenceNo,
        debit_amount AS Debit,
        credit_amount AS Credit,
        balance AS Balance,
        remarks AS Remarks,
        created_by AS CreatedBy
    FROM dealer_ledger
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id
    ORDER BY transaction_date DESC, id DESC;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_ledger_summary`$$
CREATE PROCEDURE `sp_dealer_ledger_summary`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT 
        COALESCE(SUM(debit_amount), 0) AS TotalDebit,
        COALESCE(SUM(credit_amount), 0) AS TotalCredit,
        (SELECT balance FROM dealer_ledger WHERE company_id = p_company_id AND dealer_id = p_dealer_id ORDER BY id DESC LIMIT 1) AS CurrentBalance
    FROM dealer_ledger
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id;
END$$

-- ==============================================================================
-- 2. DEALER PRICING
-- ==============================================================================

DROP PROCEDURE IF EXISTS `sp_dealer_pricing_save`$$
CREATE PROCEDURE `sp_dealer_pricing_save`(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_product_id INT,
    IN p_category_id INT,
    IN p_pricing_type VARCHAR(50),
    IN p_discount_percentage DECIMAL(5,2),
    IN p_fixed_price DECIMAL(18,2),
    IN p_start_date DATE,
    IN p_end_date DATE,
    IN p_user_id INT
)
BEGIN
    DECLARE v_id INT;
    
    SELECT id INTO v_id FROM dealer_pricing 
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id 
      AND (product_id = p_product_id OR (product_id IS NULL AND p_product_id IS NULL))
      AND (category_id = p_category_id OR (category_id IS NULL AND p_category_id IS NULL))
    LIMIT 1;

    IF v_id IS NOT NULL THEN
        UPDATE dealer_pricing
        SET pricing_type = p_pricing_type,
            discount_percentage = p_discount_percentage,
            fixed_price = p_fixed_price,
            start_date = p_start_date,
            end_date = p_end_date,
            updated_by = p_user_id
        WHERE id = v_id;
        
        INSERT INTO dealer_pricing_history (company_id, dealer_id, pricing_type, product_id, category_id, discount_percentage, fixed_price, start_date, end_date, action_type, created_by)
        VALUES (p_company_id, p_dealer_id, p_pricing_type, p_product_id, p_category_id, p_discount_percentage, p_fixed_price, p_start_date, p_end_date, 'Updated', p_user_id);
        
        SELECT v_id AS PricingId;
    ELSE
        INSERT INTO dealer_pricing (company_id, dealer_id, product_id, category_id, pricing_type, discount_percentage, fixed_price, start_date, end_date, created_by)
        VALUES (p_company_id, p_dealer_id, p_product_id, p_category_id, p_pricing_type, p_discount_percentage, p_fixed_price, p_start_date, p_end_date, p_user_id);
        
        INSERT INTO dealer_pricing_history (company_id, dealer_id, pricing_type, product_id, category_id, discount_percentage, fixed_price, start_date, end_date, action_type, created_by)
        VALUES (p_company_id, p_dealer_id, p_pricing_type, p_product_id, p_category_id, p_discount_percentage, p_fixed_price, p_start_date, p_end_date, 'Added', p_user_id);

        SELECT LAST_INSERT_ID() AS PricingId;
    END IF;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_pricing_history`$$
CREATE PROCEDURE `sp_dealer_pricing_history`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT 
        h.id, h.company_id, h.dealer_id, h.pricing_type, h.product_id, h.category_id, 
        h.discount_percentage, h.fixed_price, h.start_date, h.end_date, h.action_type, h.created_at,
        p.product_name, c.category_name
    FROM dealer_pricing_history h
    LEFT JOIN products p ON h.product_id = p.id
    LEFT JOIN categories c ON h.category_id = c.id
    WHERE h.company_id = p_company_id AND h.dealer_id = p_dealer_id
    ORDER BY h.created_at DESC;
END$$

DELIMITER ;
