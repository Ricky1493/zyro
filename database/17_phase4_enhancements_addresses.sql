DELIMITER $$

-- ==============================================================================
-- 1. CUSTOMER ADDRESSES
-- ==============================================================================

DROP PROCEDURE IF EXISTS `sp_customer_address_create`$$
CREATE PROCEDURE `sp_customer_address_create`(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_type VARCHAR(50),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_gst_number VARCHAR(50),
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
    IN p_user_id INT
)
BEGIN
    IF p_is_default_billing = 1 THEN
        UPDATE customer_addresses SET is_default_billing = 0 WHERE customer_id = p_customer_id AND company_id = p_company_id;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE customer_addresses SET is_default_shipping = 0 WHERE customer_id = p_customer_id AND company_id = p_company_id;
    END IF;

    INSERT INTO customer_addresses (
        company_id, customer_id, address_type, contact_person, mobile, alternate_mobile, email, gst_number,
        address_line1, address_line2, landmark, city, state, country, pincode,
        is_default_billing, is_default_shipping, status, created_by
    ) VALUES (
        p_company_id, p_customer_id, p_address_type, p_contact_person, p_mobile, p_alternate_mobile, p_email, p_gst_number,
        p_address_line1, p_address_line2, p_landmark, p_city, p_state, COALESCE(p_country, 'India'), p_pincode,
        COALESCE(p_is_default_billing, 0), COALESCE(p_is_default_shipping, 0), COALESCE(p_status, 'Active'), p_user_id
    );
    SELECT LAST_INSERT_ID() AS AddressId;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_address_update`$$
CREATE PROCEDURE `sp_customer_address_update`(
    IN p_company_id INT,
    IN p_address_id INT,
    IN p_address_type VARCHAR(50),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_gst_number VARCHAR(50),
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
    IN p_user_id INT
)
BEGIN
    DECLARE v_customer_id INT;
    SELECT customer_id INTO v_customer_id FROM customer_addresses WHERE address_id = p_address_id AND company_id = p_company_id;

    IF p_is_default_billing = 1 THEN
        UPDATE customer_addresses SET is_default_billing = 0 WHERE customer_id = v_customer_id AND company_id = p_company_id;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE customer_addresses SET is_default_shipping = 0 WHERE customer_id = v_customer_id AND company_id = p_company_id;
    END IF;

    UPDATE customer_addresses SET
        address_type = p_address_type,
        contact_person = p_contact_person,
        mobile = p_mobile,
        alternate_mobile = p_alternate_mobile,
        email = p_email,
        gst_number = p_gst_number,
        address_line1 = p_address_line1,
        address_line2 = p_address_line2,
        landmark = p_landmark,
        city = p_city,
        state = p_state,
        country = COALESCE(p_country, 'India'),
        pincode = p_pincode,
        is_default_billing = COALESCE(p_is_default_billing, is_default_billing),
        is_default_shipping = COALESCE(p_is_default_shipping, is_default_shipping),
        status = COALESCE(p_status, status),
        updated_by = p_user_id
    WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_address_delete`$$
CREATE PROCEDURE `sp_customer_address_delete`(
    IN p_company_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE customer_addresses SET is_deleted = 1, updated_by = p_user_id WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_address_get`$$
CREATE PROCEDURE `sp_customer_address_get`(
    IN p_company_id INT,
    IN p_address_id INT
)
BEGIN
    SELECT * FROM customer_addresses WHERE address_id = p_address_id AND company_id = p_company_id AND is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_address_list`$$
CREATE PROCEDURE `sp_customer_address_list`(
    IN p_company_id INT,
    IN p_customer_id INT
)
BEGIN
    SELECT * FROM customer_addresses WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0 ORDER BY is_default_billing DESC, is_default_shipping DESC, address_id DESC;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_address_set_default_billing`$$
CREATE PROCEDURE `sp_customer_address_set_default_billing`(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE customer_addresses SET is_default_billing = 0 WHERE customer_id = p_customer_id AND company_id = p_company_id;
    UPDATE customer_addresses SET is_default_billing = 1, updated_by = p_user_id WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_customer_address_set_default_shipping`$$
CREATE PROCEDURE `sp_customer_address_set_default_shipping`(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE customer_addresses SET is_default_shipping = 0 WHERE customer_id = p_customer_id AND company_id = p_company_id;
    UPDATE customer_addresses SET is_default_shipping = 1, updated_by = p_user_id WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

-- ==============================================================================
-- 2. DEALER ADDRESSES
-- ==============================================================================

DROP PROCEDURE IF EXISTS `sp_dealer_address_create`$$
CREATE PROCEDURE `sp_dealer_address_create`(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_type VARCHAR(50),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_gst_number VARCHAR(50),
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
    IN p_user_id INT
)
BEGIN
    IF p_is_default_billing = 1 THEN
        UPDATE dealer_addresses SET is_default_billing = 0 WHERE dealer_id = p_dealer_id AND company_id = p_company_id;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE dealer_addresses SET is_default_shipping = 0 WHERE dealer_id = p_dealer_id AND company_id = p_company_id;
    END IF;

    INSERT INTO dealer_addresses (
        company_id, dealer_id, address_type, contact_person, mobile, alternate_mobile, email, gst_number,
        address_line1, address_line2, landmark, city, state, country, pincode,
        is_default_billing, is_default_shipping, status, created_by
    ) VALUES (
        p_company_id, p_dealer_id, p_address_type, p_contact_person, p_mobile, p_alternate_mobile, p_email, p_gst_number,
        p_address_line1, p_address_line2, p_landmark, p_city, p_state, COALESCE(p_country, 'India'), p_pincode,
        COALESCE(p_is_default_billing, 0), COALESCE(p_is_default_shipping, 0), COALESCE(p_status, 'Active'), p_user_id
    );
    SELECT LAST_INSERT_ID() AS AddressId;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_address_update`$$
CREATE PROCEDURE `sp_dealer_address_update`(
    IN p_company_id INT,
    IN p_address_id INT,
    IN p_address_type VARCHAR(50),
    IN p_contact_person VARCHAR(255),
    IN p_mobile VARCHAR(20),
    IN p_alternate_mobile VARCHAR(20),
    IN p_email VARCHAR(255),
    IN p_gst_number VARCHAR(50),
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
    IN p_user_id INT
)
BEGIN
    DECLARE v_dealer_id INT;
    SELECT dealer_id INTO v_dealer_id FROM dealer_addresses WHERE address_id = p_address_id AND company_id = p_company_id;

    IF p_is_default_billing = 1 THEN
        UPDATE dealer_addresses SET is_default_billing = 0 WHERE dealer_id = v_dealer_id AND company_id = p_company_id;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE dealer_addresses SET is_default_shipping = 0 WHERE dealer_id = v_dealer_id AND company_id = p_company_id;
    END IF;

    UPDATE dealer_addresses SET
        address_type = p_address_type,
        contact_person = p_contact_person,
        mobile = p_mobile,
        alternate_mobile = p_alternate_mobile,
        email = p_email,
        gst_number = p_gst_number,
        address_line1 = p_address_line1,
        address_line2 = p_address_line2,
        landmark = p_landmark,
        city = p_city,
        state = p_state,
        country = COALESCE(p_country, 'India'),
        pincode = p_pincode,
        is_default_billing = COALESCE(p_is_default_billing, is_default_billing),
        is_default_shipping = COALESCE(p_is_default_shipping, is_default_shipping),
        status = COALESCE(p_status, status),
        updated_by = p_user_id
    WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_address_delete`$$
CREATE PROCEDURE `sp_dealer_address_delete`(
    IN p_company_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE dealer_addresses SET is_deleted = 1, updated_by = p_user_id WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_address_get`$$
CREATE PROCEDURE `sp_dealer_address_get`(
    IN p_company_id INT,
    IN p_address_id INT
)
BEGIN
    SELECT * FROM dealer_addresses WHERE address_id = p_address_id AND company_id = p_company_id AND is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_address_list`$$
CREATE PROCEDURE `sp_dealer_address_list`(
    IN p_company_id INT,
    IN p_dealer_id INT
)
BEGIN
    SELECT * FROM dealer_addresses WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0 ORDER BY is_default_billing DESC, is_default_shipping DESC, address_id DESC;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_address_set_default_billing`$$
CREATE PROCEDURE `sp_dealer_address_set_default_billing`(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE dealer_addresses SET is_default_billing = 0 WHERE dealer_id = p_dealer_id AND company_id = p_company_id;
    UPDATE dealer_addresses SET is_default_billing = 1, updated_by = p_user_id WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_dealer_address_set_default_shipping`$$
CREATE PROCEDURE `sp_dealer_address_set_default_shipping`(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE dealer_addresses SET is_default_shipping = 0 WHERE dealer_id = p_dealer_id AND company_id = p_company_id;
    UPDATE dealer_addresses SET is_default_shipping = 1, updated_by = p_user_id WHERE address_id = p_address_id AND company_id = p_company_id;
END$$

DELIMITER ;
