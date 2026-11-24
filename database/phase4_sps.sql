DELIMITER $$

-- =============================================
-- Dealer Pricing
-- =============================================
DROP PROCEDURE IF EXISTS `sp_Commerce_DealerPricing_Save`$$
CREATE PROCEDURE `sp_Commerce_DealerPricing_Save`(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_product_id INT,
    IN p_category_id INT,
    IN p_pricing_type VARCHAR(50),
    IN p_discount_percentage DECIMAL(5,2),
    IN p_fixed_price DECIMAL(18,2),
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
            updated_by = p_user_id
        WHERE id = v_id;
        
        SELECT v_id AS PricingId;
    ELSE
        INSERT INTO dealer_pricing (company_id, dealer_id, product_id, category_id, pricing_type, discount_percentage, fixed_price, created_by)
        VALUES (p_company_id, p_dealer_id, p_product_id, p_category_id, p_pricing_type, p_discount_percentage, p_fixed_price, p_user_id);
        
        SELECT LAST_INSERT_ID() AS PricingId;
    END IF;
END$$

DROP PROCEDURE IF EXISTS `sp_Commerce_DealerPricing_List`$$
CREATE PROCEDURE `sp_Commerce_DealerPricing_List`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT dp.id, dp.company_id, dp.dealer_id, dp.product_id, dp.category_id, 
           dp.pricing_type, dp.discount_percentage, dp.fixed_price,
           p.product_name, c.category_name
    FROM dealer_pricing dp
    LEFT JOIN products p ON dp.product_id = p.id
    LEFT JOIN categories c ON dp.category_id = c.id
    WHERE dp.company_id = p_company_id AND dp.dealer_id = p_dealer_id;
END$$

-- =============================================
-- Dealer Credit & Ledger
-- =============================================
DROP PROCEDURE IF EXISTS `sp_Commerce_DealerCredit_Summary`$$
CREATE PROCEDURE `sp_Commerce_DealerCredit_Summary`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT id, company_id, dealer_id, credit_limit, available_credit, outstanding_amount, overdue_amount, last_payment_date
    FROM dealer_credit
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id;
END$$

DROP PROCEDURE IF EXISTS `sp_Commerce_DealerLedger_Add`$$
CREATE PROCEDURE `sp_Commerce_DealerLedger_Add`(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_transaction_date DATE,
    IN p_transaction_type VARCHAR(50),
    IN p_reference_no VARCHAR(100),
    IN p_debit_amount DECIMAL(18,2),
    IN p_credit_amount DECIMAL(18,2),
    IN p_remarks TEXT,
    IN p_user_id INT
)
BEGIN
    DECLARE v_current_balance DECIMAL(18,2) DEFAULT 0;
    
    -- Get current balance
    SELECT COALESCE(balance, 0) INTO v_current_balance 
    FROM dealer_ledger 
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id
    ORDER BY id DESC LIMIT 1;
    
    -- Calculate new balance
    SET v_current_balance = v_current_balance + p_debit_amount - p_credit_amount;
    
    INSERT INTO dealer_ledger (
        company_id, dealer_id, transaction_date, transaction_type, 
        reference_no, debit_amount, credit_amount, balance, remarks, created_by
    ) VALUES (
        p_company_id, p_dealer_id, p_transaction_date, p_transaction_type,
        p_reference_no, p_debit_amount, p_credit_amount, v_current_balance, p_remarks, p_user_id
    );
    
    -- Also update dealer_credit table
    INSERT INTO dealer_credit (company_id, dealer_id, credit_limit, available_credit, outstanding_amount)
    VALUES (p_company_id, p_dealer_id, 0, 0, v_current_balance)
    ON DUPLICATE KEY UPDATE 
        outstanding_amount = v_current_balance,
        available_credit = CASE WHEN credit_limit > 0 THEN credit_limit - v_current_balance ELSE 0 END,
        last_payment_date = CASE WHEN p_credit_amount > 0 THEN p_transaction_date ELSE last_payment_date END;
        
    SELECT LAST_INSERT_ID() AS LedgerId;
END$$

DELIMITER ;
