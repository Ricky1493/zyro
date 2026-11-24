
DELIMITER $$

DROP PROCEDURE IF EXISTS sp_Commerce_Customer_Save$$
CREATE PROCEDURE sp_Commerce_Customer_Save(
    IN p_id INT,
    IN p_company_id INT,
    IN p_customer_code VARCHAR(50),
    IN p_customer_name VARCHAR(255),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_gst_number VARCHAR(50),
    IN p_pan_number VARCHAR(50),
    IN p_date_of_birth DATE,
    IN p_company_name VARCHAR(255),
    IN p_status VARCHAR(20),
    IN p_remarks TEXT,
    IN p_source VARCHAR(50),
    IN p_user_id INT,
    OUT p_new_id INT,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = '';
    SET p_new_id = p_id;

    IF p_id = 0 THEN
        INSERT INTO customers (
            company_id, customer_code, customer_name, contact_person, mobile, alternate_mobile,
            email, gst_number, pan_number, date_of_birth, company_name, status, remarks, source, created_by
        ) VALUES (
            p_company_id, p_customer_code, p_customer_name, p_contact_person, p_mobile, p_alternate_mobile,
            p_email, p_gst_number, p_pan_number, p_date_of_birth, p_company_name, p_status, p_remarks, COALESCE(p_source, 'Manual'), p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE customers SET
            customer_code = p_customer_code,
            customer_name = p_customer_name,
            contact_person = p_contact_person,
            mobile = p_mobile,
            alternate_mobile = p_alternate_mobile,
            email = p_email,
            gst_number = p_gst_number,
            pan_number = p_pan_number,
            date_of_birth = p_date_of_birth,
            company_name = p_company_name,
            status = p_status,
            remarks = p_remarks,
            source = COALESCE(p_source, source),
            updated_by = p_user_id
        WHERE id = p_id AND company_id = p_company_id;
    END IF;
END$$


DROP PROCEDURE IF EXISTS sp_Commerce_Customer_GetById$$
CREATE PROCEDURE sp_Commerce_Customer_GetById(
    IN p_company_id INT,
    IN p_id INT
)
BEGIN
    SELECT * FROM customers WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;
    SELECT * FROM customer_addresses WHERE customer_id = p_id AND company_id = p_company_id AND is_deleted = 0;
END$$


DROP PROCEDURE IF EXISTS sp_Commerce_Customer_GetAll$$
CREATE PROCEDURE sp_Commerce_Customer_GetAll(
    IN p_company_id INT,
    IN p_search VARCHAR(255),
    IN p_status VARCHAR(20),
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM customers
    WHERE company_id = p_company_id AND is_deleted = 0
      AND (p_status = '' OR status = p_status)
      AND (p_search = '' OR customer_name LIKE CONCAT('%', p_search, '%')
                         OR customer_code LIKE CONCAT('%', p_search, '%')
                         OR mobile LIKE CONCAT('%', p_search, '%')
                         OR email LIKE CONCAT('%', p_search, '%'));

    SELECT id, company_id, customer_code, customer_name, contact_person, mobile, alternate_mobile,
           email, gst_number, pan_number, date_of_birth, company_name, status, remarks, source, created_at, created_by
    FROM customers
    WHERE company_id = p_company_id AND is_deleted = 0
      AND (p_status = '' OR status = p_status)
      AND (p_search = '' OR customer_name LIKE CONCAT('%', p_search, '%')
                         OR customer_code LIKE CONCAT('%', p_search, '%')
                         OR mobile LIKE CONCAT('%', p_search, '%')
                         OR email LIKE CONCAT('%', p_search, '%'))
    ORDER BY created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END$$


DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_Save$$
CREATE PROCEDURE sp_Commerce_Dealer_Save(
    IN p_id INT,
    IN p_company_id INT,
    IN p_dealer_code VARCHAR(50),
    IN p_dealer_name VARCHAR(255),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_gst_number VARCHAR(50),
    IN p_pan_number VARCHAR(50),
    IN p_payment_terms VARCHAR(255),
    IN p_status VARCHAR(20),
    IN p_remarks TEXT,
    IN p_source VARCHAR(50),
    IN p_user_id INT,
    OUT p_new_id INT,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = '';
    SET p_new_id = p_id;

    IF p_id = 0 THEN
        INSERT INTO dealers (
            company_id, dealer_code, dealer_name, contact_person, mobile, alternate_mobile,
            email, gst_number, pan_number, payment_terms, status, remarks, source, created_by
        ) VALUES (
            p_company_id, p_dealer_code, p_dealer_name, p_contact_person, p_mobile, p_alternate_mobile,
            p_email, p_gst_number, p_pan_number, p_payment_terms, p_status, p_remarks, COALESCE(p_source, 'Manual'), p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();

        -- Initialize Dealer Credit
        INSERT INTO dealer_credit (company_id, dealer_id) VALUES (p_company_id, p_new_id);
    ELSE
        UPDATE dealers SET
            dealer_code = p_dealer_code,
            dealer_name = p_dealer_name,
            contact_person = p_contact_person,
            mobile = p_mobile,
            alternate_mobile = p_alternate_mobile,
            email = p_email,
            gst_number = p_gst_number,
            pan_number = p_pan_number,
            payment_terms = p_payment_terms,
            status = p_status,
            remarks = p_remarks,
            source = COALESCE(p_source, source),
            updated_by = p_user_id
        WHERE id = p_id AND company_id = p_company_id;
    END IF;
END$$


DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_GetById$$
CREATE PROCEDURE sp_Commerce_Dealer_GetById(
    IN p_company_id INT,
    IN p_id INT
)
BEGIN
    SELECT * FROM dealers WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;
    SELECT * FROM dealer_addresses WHERE dealer_id = p_id AND company_id = p_company_id AND is_deleted = 0;
    SELECT * FROM dealer_credit WHERE dealer_id = p_id AND company_id = p_company_id;
END$$


DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_GetAll$$
CREATE PROCEDURE sp_Commerce_Dealer_GetAll(
    IN p_company_id INT,
    IN p_search VARCHAR(255),
    IN p_status VARCHAR(20),
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;

    SELECT COUNT(*) AS total_count
    FROM dealers d
    WHERE d.company_id = p_company_id AND d.is_deleted = 0
      AND (p_status = '' OR d.status = p_status)
      AND (p_search = '' OR d.dealer_name LIKE CONCAT('%', p_search, '%')
                         OR d.dealer_code LIKE CONCAT('%', p_search, '%')
                         OR d.mobile LIKE CONCAT('%', p_search, '%')
                         OR d.email LIKE CONCAT('%', p_search, '%'));

    SELECT d.id, d.company_id, d.dealer_code, d.dealer_name, d.contact_person, d.mobile, d.alternate_mobile,
           d.email, d.gst_number, d.pan_number, d.payment_terms, d.status, d.remarks, d.source, d.created_at,
           c.outstanding_amount, c.credit_limit, c.available_credit
    FROM dealers d
    LEFT JOIN dealer_credit c ON d.id = c.dealer_id
    WHERE d.company_id = p_company_id AND d.is_deleted = 0
      AND (p_status = '' OR d.status = p_status)
      AND (p_search = '' OR d.dealer_name LIKE CONCAT('%', p_search, '%')
                         OR d.dealer_code LIKE CONCAT('%', p_search, '%')
                         OR d.mobile LIKE CONCAT('%', p_search, '%')
                         OR d.email LIKE CONCAT('%', p_search, '%'))
    ORDER BY d.created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END$$

DELIMITER ;
