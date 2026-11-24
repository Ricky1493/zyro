-- =====================================================================================
-- Phase 4: Customer SPs (Customers & Customer Addresses)
-- =====================================================================================

-- ── CUSTOMERS ────────────────────────────────────────────────────────────────────────

DROP PROCEDURE IF EXISTS sp_Commerce_Customer_Save;
CREATE PROCEDURE sp_Commerce_Customer_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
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
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_dup INT DEFAULT 0;
    SET p_error = NULL;

    IF p_id = 0 THEN
        SELECT COUNT(*) INTO v_dup FROM customers WHERE company_id = p_company_id AND mobile = p_mobile AND is_deleted = 0;
        IF v_dup > 0 THEN
            SET p_error = 'Mobile number already exists.';
        ELSE
            INSERT INTO customers (
                company_id, customer_code, customer_name, contact_person, mobile, alternate_mobile,
                email, gst_number, pan_number, date_of_birth, company_name, status, remarks,
                created_by, updated_by
            ) VALUES (
                p_company_id, p_customer_code, p_customer_name, p_contact_person, p_mobile, p_alternate_mobile,
                p_email, p_gst_number, p_pan_number, p_date_of_birth, p_company_name, p_status, p_remarks,
                p_user_id, p_user_id
            );
            SET p_new_id = LAST_INSERT_ID();
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_dup FROM customers WHERE company_id = p_company_id AND mobile = p_mobile AND id != p_id AND is_deleted = 0;
        IF v_dup > 0 THEN
            SET p_error = 'Mobile number already exists.';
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
                updated_by = p_user_id
            WHERE id = p_id AND company_id = p_company_id;
            SET p_new_id = p_id;
        END IF;
    END IF;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_Customer_GetById;
CREATE PROCEDURE sp_Commerce_Customer_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT * FROM customers WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;
    
    SELECT * FROM customer_addresses WHERE customer_id = p_id AND is_deleted = 0 ORDER BY created_at ASC;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_Customer_GetAll;
CREATE PROCEDURE sp_Commerce_Customer_GetAll(
    IN p_company_id INT UNSIGNED,
    IN p_search VARCHAR(100),
    IN p_status VARCHAR(20),
    IN p_page INT,
    IN p_page_size INT
)
BEGIN
    DECLARE v_offset INT;
    SET v_offset = (p_page - 1) * p_page_size;
    IF p_search IS NULL THEN SET p_search = ''; END IF;
    IF p_status IS NULL THEN SET p_status = ''; END IF;

    SELECT COUNT(*) AS total_count
    FROM customers
    WHERE company_id = p_company_id AND is_deleted = 0
      AND (p_status = '' OR status = p_status)
      AND (p_search = '' OR customer_name LIKE CONCAT('%', p_search, '%') OR mobile LIKE CONCAT('%', p_search, '%') OR email LIKE CONCAT('%', p_search, '%') OR customer_code LIKE CONCAT('%', p_search, '%'));

    SELECT *
    FROM customers
    WHERE company_id = p_company_id AND is_deleted = 0
      AND (p_status = '' OR status = p_status)
      AND (p_search = '' OR customer_name LIKE CONCAT('%', p_search, '%') OR mobile LIKE CONCAT('%', p_search, '%') OR email LIKE CONCAT('%', p_search, '%') OR customer_code LIKE CONCAT('%', p_search, '%'))
    ORDER BY created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_Customer_UpdateStatus;
CREATE PROCEDURE sp_Commerce_Customer_UpdateStatus(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_status VARCHAR(20),
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    UPDATE customers SET status = p_status, updated_by = p_user_id WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;
    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Customer not found.';
    END IF;
END;


-- ── CUSTOMER ADDRESSES ───────────────────────────────────────────────────────────────

DROP PROCEDURE IF EXISTS sp_Commerce_CustomerAddress_Save;
CREATE PROCEDURE sp_Commerce_CustomerAddress_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_customer_id INT UNSIGNED,
    IN p_address_type VARCHAR(50),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_address_line1 VARCHAR(255),
    IN p_address_line2 VARCHAR(255),
    IN p_landmark VARCHAR(255),
    IN p_city VARCHAR(100),
    IN p_state VARCHAR(100),
    IN p_country VARCHAR(100),
    IN p_pincode VARCHAR(20),
    IN p_is_default_billing TINYINT(1),
    IN p_is_default_shipping TINYINT(1),
    IN p_status VARCHAR(20),
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;

    IF p_is_default_billing = 1 THEN
        UPDATE customer_addresses SET is_default_billing = 0 WHERE customer_id = p_customer_id AND is_deleted = 0;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE customer_addresses SET is_default_shipping = 0 WHERE customer_id = p_customer_id AND is_deleted = 0;
    END IF;

    IF p_id = 0 THEN
        INSERT INTO customer_addresses (
            company_id, customer_id, address_type, contact_person, mobile,
            address_line1, address_line2, landmark, city, state, country, pincode,
            is_default_billing, is_default_shipping, status, created_by, updated_by
        ) VALUES (
            p_company_id, p_customer_id, p_address_type, p_contact_person, p_mobile,
            p_address_line1, p_address_line2, p_landmark, p_city, p_state, p_country, p_pincode,
            p_is_default_billing, p_is_default_shipping, p_status, p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE customer_addresses SET
            address_type = p_address_type,
            contact_person = p_contact_person,
            mobile = p_mobile,
            address_line1 = p_address_line1,
            address_line2 = p_address_line2,
            landmark = p_landmark,
            city = p_city,
            state = p_state,
            country = p_country,
            pincode = p_pincode,
            is_default_billing = p_is_default_billing,
            is_default_shipping = p_is_default_shipping,
            status = p_status,
            updated_by = p_user_id
        WHERE id = p_id AND company_id = p_company_id AND customer_id = p_customer_id;
        SET p_new_id = p_id;
    END IF;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_CustomerAddress_Delete;
CREATE PROCEDURE sp_Commerce_CustomerAddress_Delete(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    UPDATE customer_addresses SET is_deleted = 1, updated_by = p_user_id WHERE id = p_id AND company_id = p_company_id;
    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Address not found.';
    END IF;
END;
