-- Migration 63: Hard-delete stored procedure sp_Commerce_Customer_Delete

DROP PROCEDURE IF EXISTS sp_Commerce_Customer_Delete;
CREATE PROCEDURE sp_Commerce_Customer_Delete(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        SET p_error = 'Cannot delete customer because it is referenced by existing deals, orders, or invoices.';
    END;

    SET p_error = NULL;
    DELETE FROM customer_addresses
    WHERE customer_id = p_id
      AND company_id = p_company_id;

    DELETE FROM customers
    WHERE id = p_id
      AND company_id = p_company_id;

    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Customer not found.';
    END IF;
END;
