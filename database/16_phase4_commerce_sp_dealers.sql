-- =====================================================================================
-- Phase 4: Dealer SPs (Dealers, Addresses, Pricing, Credit)
-- =====================================================================================

-- ── DEALERS ──────────────────────────────────────────────────────────────────────────

DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_Save;
CREATE PROCEDURE sp_Commerce_Dealer_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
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
    IN p_user_id INT UNSIGNED,
    OUT p_new_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_dup INT DEFAULT 0;
    SET p_error = NULL;

    IF p_id = 0 THEN
        SELECT COUNT(*) INTO v_dup FROM dealers WHERE company_id = p_company_id AND mobile = p_mobile AND is_deleted = 0;
        IF v_dup > 0 THEN
            SET p_error = 'Mobile number already exists.';
        ELSE
            INSERT INTO dealers (
                company_id, dealer_code, dealer_name, contact_person, mobile, alternate_mobile,
                email, gst_number, pan_number, payment_terms, status, remarks,
                created_by, updated_by
            ) VALUES (
                p_company_id, p_dealer_code, p_dealer_name, p_contact_person, p_mobile, p_alternate_mobile,
                p_email, p_gst_number, p_pan_number, p_payment_terms, p_status, p_remarks,
                p_user_id, p_user_id
            );
            SET p_new_id = LAST_INSERT_ID();
            
            -- Initialize Dealer Credit record
            INSERT INTO dealer_credit (company_id, dealer_id, updated_by) VALUES (p_company_id, p_new_id, p_user_id);
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_dup FROM dealers WHERE company_id = p_company_id AND mobile = p_mobile AND id != p_id AND is_deleted = 0;
        IF v_dup > 0 THEN
            SET p_error = 'Mobile number already exists.';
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
                updated_by = p_user_id
            WHERE id = p_id AND company_id = p_company_id;
            SET p_new_id = p_id;
        END IF;
    END IF;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_GetById;
CREATE PROCEDURE sp_Commerce_Dealer_GetById(
    IN p_company_id INT UNSIGNED,
    IN p_id INT UNSIGNED
)
BEGIN
    SELECT * FROM dealers WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;
    
    SELECT * FROM dealer_addresses WHERE dealer_id = p_id AND is_deleted = 0 ORDER BY created_at ASC;
    
    SELECT * FROM dealer_credit WHERE dealer_id = p_id;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_GetAll;
CREATE PROCEDURE sp_Commerce_Dealer_GetAll(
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
    FROM dealers d
    WHERE d.company_id = p_company_id AND d.is_deleted = 0
      AND (p_status = '' OR d.status = p_status)
      AND (p_search = '' OR d.dealer_name LIKE CONCAT('%', p_search, '%') OR d.mobile LIKE CONCAT('%', p_search, '%') OR d.email LIKE CONCAT('%', p_search, '%') OR d.dealer_code LIKE CONCAT('%', p_search, '%'));

    SELECT d.*, c.outstanding_amount, c.credit_limit, c.available_credit
    FROM dealers d
    LEFT JOIN dealer_credit c ON d.id = c.dealer_id
    WHERE d.company_id = p_company_id AND d.is_deleted = 0
      AND (p_status = '' OR d.status = p_status)
      AND (p_search = '' OR d.dealer_name LIKE CONCAT('%', p_search, '%') OR d.mobile LIKE CONCAT('%', p_search, '%') OR d.email LIKE CONCAT('%', p_search, '%') OR d.dealer_code LIKE CONCAT('%', p_search, '%'))
    ORDER BY d.created_at DESC
    LIMIT p_page_size OFFSET v_offset;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_Dealer_UpdateStatus;
CREATE PROCEDURE sp_Commerce_Dealer_UpdateStatus(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_status VARCHAR(20),
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    UPDATE dealers SET status = p_status, updated_by = p_user_id WHERE id = p_id AND company_id = p_company_id AND is_deleted = 0;
    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Dealer not found.';
    END IF;
END;


-- ── DEALER ADDRESSES ─────────────────────────────────────────────────────────────────

DROP PROCEDURE IF EXISTS sp_Commerce_DealerAddress_Save;
CREATE PROCEDURE sp_Commerce_DealerAddress_Save(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_dealer_id INT UNSIGNED,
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
        UPDATE dealer_addresses SET is_default_billing = 0 WHERE dealer_id = p_dealer_id AND is_deleted = 0;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE dealer_addresses SET is_default_shipping = 0 WHERE dealer_id = p_dealer_id AND is_deleted = 0;
    END IF;

    IF p_id = 0 THEN
        INSERT INTO dealer_addresses (
            company_id, dealer_id, address_type, contact_person, mobile,
            address_line1, address_line2, landmark, city, state, country, pincode,
            is_default_billing, is_default_shipping, status, created_by, updated_by
        ) VALUES (
            p_company_id, p_dealer_id, p_address_type, p_contact_person, p_mobile,
            p_address_line1, p_address_line2, p_landmark, p_city, p_state, p_country, p_pincode,
            p_is_default_billing, p_is_default_shipping, p_status, p_user_id, p_user_id
        );
        SET p_new_id = LAST_INSERT_ID();
    ELSE
        UPDATE dealer_addresses SET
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
        WHERE id = p_id AND company_id = p_company_id AND dealer_id = p_dealer_id;
        SET p_new_id = p_id;
    END IF;
END;


DROP PROCEDURE IF EXISTS sp_Commerce_DealerAddress_Delete;
CREATE PROCEDURE sp_Commerce_DealerAddress_Delete(
    IN p_id INT UNSIGNED,
    IN p_company_id INT UNSIGNED,
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    UPDATE dealer_addresses SET is_deleted = 1, updated_by = p_user_id WHERE id = p_id AND company_id = p_company_id;
    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Address not found.';
    END IF;
END;

-- ── DEALER CREDIT ────────────────────────────────────────────────────────────────────

DROP PROCEDURE IF EXISTS sp_Commerce_DealerCredit_Update;
CREATE PROCEDURE sp_Commerce_DealerCredit_Update(
    IN p_company_id INT UNSIGNED,
    IN p_dealer_id INT UNSIGNED,
    IN p_credit_limit DECIMAL(18,2),
    IN p_user_id INT UNSIGNED,
    OUT p_error VARCHAR(255)
)
BEGIN
    SET p_error = NULL;
    
    UPDATE dealer_credit 
    SET credit_limit = p_credit_limit,
        available_credit = p_credit_limit - outstanding_amount,
        updated_by = p_user_id
    WHERE dealer_id = p_dealer_id AND company_id = p_company_id;
    
    IF ROW_COUNT() = 0 THEN
        SET p_error = 'Dealer credit record not found.';
    END IF;
END;
