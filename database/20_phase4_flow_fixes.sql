-- Phase 4 compatibility and flow fixes.
-- Safe to apply after the base Phase 4 scripts even when enhancements 16-19
-- were not previously installed.

SET @rename_customer_address_id = IF(
    EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'customer_addresses' AND column_name = 'id'
    ),
    'ALTER TABLE customer_addresses CHANGE COLUMN id address_id INT UNSIGNED NOT NULL AUTO_INCREMENT',
    'SELECT 1'
);
PREPARE stmt FROM @rename_customer_address_id;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @rename_dealer_address_id = IF(
    EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE() AND table_name = 'dealer_addresses' AND column_name = 'id'
    ),
    'ALTER TABLE dealer_addresses CHANGE COLUMN id address_id INT UNSIGNED NOT NULL AUTO_INCREMENT',
    'SELECT 1'
);
PREPARE stmt FROM @rename_dealer_address_id;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

ALTER TABLE customer_addresses
    ADD COLUMN IF NOT EXISTS alternate_mobile VARCHAR(20) NULL AFTER mobile,
    ADD COLUMN IF NOT EXISTS email VARCHAR(255) NULL AFTER alternate_mobile,
    ADD COLUMN IF NOT EXISTS gst_number VARCHAR(50) NULL AFTER email;

ALTER TABLE dealer_addresses
    ADD COLUMN IF NOT EXISTS alternate_mobile VARCHAR(20) NULL AFTER mobile,
    ADD COLUMN IF NOT EXISTS email VARCHAR(255) NULL AFTER alternate_mobile,
    ADD COLUMN IF NOT EXISTS gst_number VARCHAR(50) NULL AFTER email;

ALTER TABLE dealer_pricing
    ADD COLUMN IF NOT EXISTS start_date DATE NULL AFTER fixed_price,
    ADD COLUMN IF NOT EXISTS end_date DATE NULL AFTER start_date;

ALTER TABLE dealer_pricing_history
    ADD COLUMN IF NOT EXISTS discount_percentage DECIMAL(5,2) NULL,
    ADD COLUMN IF NOT EXISTS fixed_price DECIMAL(18,2) NULL,
    ADD COLUMN IF NOT EXISTS start_date DATE NULL,
    ADD COLUMN IF NOT EXISTS end_date DATE NULL,
    ADD COLUMN IF NOT EXISTS action_type VARCHAR(50) NULL,
    ADD COLUMN IF NOT EXISTS created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN IF NOT EXISTS created_by INT UNSIGNED NULL;

CREATE TABLE IF NOT EXISTS dealer_credit_history (
    history_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    dealer_id INT UNSIGNED NOT NULL,
    old_credit_limit DECIMAL(18,2) NOT NULL DEFAULT 0,
    new_credit_limit DECIMAL(18,2) NOT NULL DEFAULT 0,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    changed_by INT UNSIGNED NULL,
    INDEX ix_credit_history_dealer (company_id, dealer_id, changed_at)
);

CREATE TABLE IF NOT EXISTS order_addresses (
    order_address_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    address_type VARCHAR(50) NULL,
    contact_person VARCHAR(255) NULL,
    mobile VARCHAR(20) NULL,
    address_line1 VARCHAR(255) NULL,
    address_line2 VARCHAR(255) NULL,
    city VARCHAR(100) NULL,
    state VARCHAR(100) NULL,
    country VARCHAR(100) NULL DEFAULT 'India',
    pincode VARCHAR(20) NULL,
    INDEX ix_order_addresses_order (order_id)
);

DELIMITER $$

DROP PROCEDURE IF EXISTS sp_customer_address_create$$
CREATE PROCEDURE sp_customer_address_create(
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
        UPDATE customer_addresses
        SET is_default_billing = 0
        WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;
    IF p_is_default_shipping = 1 THEN
        UPDATE customer_addresses
        SET is_default_shipping = 0
        WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;

    INSERT INTO customer_addresses (
        company_id, customer_id, address_type, contact_person, mobile, alternate_mobile,
        email, gst_number, address_line1, address_line2, landmark, city, state, country,
        pincode, is_default_billing, is_default_shipping, status, created_by, updated_by
    ) VALUES (
        p_company_id, p_customer_id, p_address_type, p_contact_person, p_mobile, p_alternate_mobile,
        p_email, p_gst_number, p_address_line1, p_address_line2, p_landmark, p_city, p_state,
        COALESCE(NULLIF(p_country, ''), 'India'), p_pincode, COALESCE(p_is_default_billing, 0),
        COALESCE(p_is_default_shipping, 0), COALESCE(NULLIF(p_status, ''), 'Active'), p_user_id, p_user_id
    );
    SELECT LAST_INSERT_ID() AS AddressId;
END$$

DROP PROCEDURE IF EXISTS sp_customer_address_list$$
CREATE PROCEDURE sp_customer_address_list(IN p_company_id INT, IN p_customer_id INT)
BEGIN
    SELECT *
    FROM customer_addresses
    WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0
    ORDER BY is_default_billing DESC, is_default_shipping DESC, address_id DESC;
END$$

DROP PROCEDURE IF EXISTS sp_customer_address_update$$
CREATE PROCEDURE sp_customer_address_update(
    IN p_company_id INT,
    IN p_address_id INT,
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
        UPDATE customer_addresses
        SET is_default_billing = 0
        WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE customer_addresses
        SET is_default_shipping = 0
        WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;

    UPDATE customer_addresses
    SET address_type = p_address_type,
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
        country = COALESCE(NULLIF(p_country, ''), 'India'),
        pincode = p_pincode,
        is_default_billing = p_is_default_billing,
        is_default_shipping = p_is_default_shipping,
        status = p_status,
        updated_by = p_user_id
    WHERE address_id = p_address_id
      AND customer_id = p_customer_id
      AND company_id = p_company_id
      AND is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS sp_customer_address_delete$$
CREATE PROCEDURE sp_customer_address_delete(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE customer_addresses
    SET is_deleted = 1,
        is_default_billing = 0,
        is_default_shipping = 0,
        updated_by = p_user_id
    WHERE address_id = p_address_id
      AND customer_id = p_customer_id
      AND company_id = p_company_id
      AND is_deleted = 0;
    SELECT ROW_COUNT() AS AffectedRows;
END$$

DROP PROCEDURE IF EXISTS sp_customer_address_get$$
CREATE PROCEDURE sp_customer_address_get(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_id INT
)
BEGIN
    SELECT *
    FROM customer_addresses
    WHERE address_id = p_address_id
      AND customer_id = p_customer_id
      AND company_id = p_company_id
      AND is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS sp_customer_address_set_default_billing$$
CREATE PROCEDURE sp_customer_address_set_default_billing(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    SELECT COUNT(*) INTO v_exists
    FROM customer_addresses
    WHERE address_id = p_address_id
      AND customer_id = p_customer_id
      AND company_id = p_company_id
      AND is_deleted = 0;

    IF v_exists = 1 THEN
        UPDATE customer_addresses
        SET is_default_billing = 0
        WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0;
        UPDATE customer_addresses
        SET is_default_billing = 1, updated_by = p_user_id
        WHERE address_id = p_address_id AND customer_id = p_customer_id AND company_id = p_company_id;
    END IF;
    SELECT v_exists AS AffectedRows;
END$$

DROP PROCEDURE IF EXISTS sp_customer_address_set_default_shipping$$
CREATE PROCEDURE sp_customer_address_set_default_shipping(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    SELECT COUNT(*) INTO v_exists
    FROM customer_addresses
    WHERE address_id = p_address_id
      AND customer_id = p_customer_id
      AND company_id = p_company_id
      AND is_deleted = 0;

    IF v_exists = 1 THEN
        UPDATE customer_addresses
        SET is_default_shipping = 0
        WHERE customer_id = p_customer_id AND company_id = p_company_id AND is_deleted = 0;
        UPDATE customer_addresses
        SET is_default_shipping = 1, updated_by = p_user_id
        WHERE address_id = p_address_id AND customer_id = p_customer_id AND company_id = p_company_id;
    END IF;
    SELECT v_exists AS AffectedRows;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_create$$
CREATE PROCEDURE sp_dealer_address_create(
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
        UPDATE dealer_addresses
        SET is_default_billing = 0
        WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;
    IF p_is_default_shipping = 1 THEN
        UPDATE dealer_addresses
        SET is_default_shipping = 0
        WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;

    INSERT INTO dealer_addresses (
        company_id, dealer_id, address_type, contact_person, mobile, alternate_mobile,
        email, gst_number, address_line1, address_line2, landmark, city, state, country,
        pincode, is_default_billing, is_default_shipping, status, created_by, updated_by
    ) VALUES (
        p_company_id, p_dealer_id, p_address_type, p_contact_person, p_mobile, p_alternate_mobile,
        p_email, p_gst_number, p_address_line1, p_address_line2, p_landmark, p_city, p_state,
        COALESCE(NULLIF(p_country, ''), 'India'), p_pincode, COALESCE(p_is_default_billing, 0),
        COALESCE(p_is_default_shipping, 0), COALESCE(NULLIF(p_status, ''), 'Active'), p_user_id, p_user_id
    );
    SELECT LAST_INSERT_ID() AS AddressId;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_list$$
CREATE PROCEDURE sp_dealer_address_list(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT *
    FROM dealer_addresses
    WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0
    ORDER BY is_default_billing DESC, is_default_shipping DESC, address_id DESC;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_update$$
CREATE PROCEDURE sp_dealer_address_update(
    IN p_company_id INT,
    IN p_address_id INT,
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
        UPDATE dealer_addresses
        SET is_default_billing = 0
        WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;

    IF p_is_default_shipping = 1 THEN
        UPDATE dealer_addresses
        SET is_default_shipping = 0
        WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;
    END IF;

    UPDATE dealer_addresses
    SET address_type = p_address_type,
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
        country = COALESCE(NULLIF(p_country, ''), 'India'),
        pincode = p_pincode,
        is_default_billing = p_is_default_billing,
        is_default_shipping = p_is_default_shipping,
        status = p_status,
        updated_by = p_user_id
    WHERE address_id = p_address_id
      AND dealer_id = p_dealer_id
      AND company_id = p_company_id
      AND is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_delete$$
CREATE PROCEDURE sp_dealer_address_delete(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    UPDATE dealer_addresses
    SET is_deleted = 1,
        is_default_billing = 0,
        is_default_shipping = 0,
        updated_by = p_user_id
    WHERE address_id = p_address_id
      AND dealer_id = p_dealer_id
      AND company_id = p_company_id
      AND is_deleted = 0;
    SELECT ROW_COUNT() AS AffectedRows;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_get$$
CREATE PROCEDURE sp_dealer_address_get(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_id INT
)
BEGIN
    SELECT *
    FROM dealer_addresses
    WHERE address_id = p_address_id
      AND dealer_id = p_dealer_id
      AND company_id = p_company_id
      AND is_deleted = 0;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_set_default_billing$$
CREATE PROCEDURE sp_dealer_address_set_default_billing(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    SELECT COUNT(*) INTO v_exists
    FROM dealer_addresses
    WHERE address_id = p_address_id
      AND dealer_id = p_dealer_id
      AND company_id = p_company_id
      AND is_deleted = 0;

    IF v_exists = 1 THEN
        UPDATE dealer_addresses
        SET is_default_billing = 0
        WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;
        UPDATE dealer_addresses
        SET is_default_billing = 1, updated_by = p_user_id
        WHERE address_id = p_address_id AND dealer_id = p_dealer_id AND company_id = p_company_id;
    END IF;
    SELECT v_exists AS AffectedRows;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_address_set_default_shipping$$
CREATE PROCEDURE sp_dealer_address_set_default_shipping(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_address_id INT,
    IN p_user_id INT
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    SELECT COUNT(*) INTO v_exists
    FROM dealer_addresses
    WHERE address_id = p_address_id
      AND dealer_id = p_dealer_id
      AND company_id = p_company_id
      AND is_deleted = 0;

    IF v_exists = 1 THEN
        UPDATE dealer_addresses
        SET is_default_shipping = 0
        WHERE dealer_id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;
        UPDATE dealer_addresses
        SET is_default_shipping = 1, updated_by = p_user_id
        WHERE address_id = p_address_id AND dealer_id = p_dealer_id AND company_id = p_company_id;
    END IF;
    SELECT v_exists AS AffectedRows;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_credit_summary$$
CREATE PROCEDURE sp_dealer_credit_summary(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT id, dealer_id, credit_limit, available_credit, outstanding_amount, overdue_amount, last_payment_date
    FROM dealer_credit
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_credit_update$$
CREATE PROCEDURE sp_dealer_credit_update(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_credit_limit DECIMAL(18,2),
    IN p_user_id INT,
    OUT p_error VARCHAR(255)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    DECLARE v_old_limit DECIMAL(18,2) DEFAULT 0;
    SET p_error = NULL;

    SELECT COUNT(*) INTO v_exists
    FROM dealers
    WHERE id = p_dealer_id AND company_id = p_company_id AND is_deleted = 0;

    IF v_exists = 0 THEN
        SET p_error = 'Dealer not found.';
    ELSE
        SELECT COALESCE(MAX(credit_limit), 0) INTO v_old_limit
        FROM dealer_credit
        WHERE company_id = p_company_id AND dealer_id = p_dealer_id;

        INSERT INTO dealer_credit
            (company_id, dealer_id, credit_limit, available_credit, outstanding_amount, updated_by)
        VALUES
            (p_company_id, p_dealer_id, p_credit_limit, p_credit_limit, 0, p_user_id)
        ON DUPLICATE KEY UPDATE
            credit_limit = p_credit_limit,
            available_credit = GREATEST(p_credit_limit - outstanding_amount, 0),
            updated_by = p_user_id;

        IF v_old_limit <> p_credit_limit THEN
            INSERT INTO dealer_credit_history
                (company_id, dealer_id, old_credit_limit, new_credit_limit, changed_by)
            VALUES
                (p_company_id, p_dealer_id, v_old_limit, p_credit_limit, p_user_id);
        END IF;
    END IF;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_credit_history$$
CREATE PROCEDURE sp_dealer_credit_history(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT history_id AS HistoryId,
           dealer_id AS DealerId,
           old_credit_limit AS OldCreditLimit,
           new_credit_limit AS NewCreditLimit,
           changed_at AS ChangedAt,
           changed_by AS ChangedBy
    FROM dealer_credit_history
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id
    ORDER BY changed_at DESC, history_id DESC;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_ledger_list$$
CREATE PROCEDURE sp_dealer_ledger_list(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT id AS LedgerId,
           company_id AS CompanyId,
           dealer_id AS DealerId,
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

DROP PROCEDURE IF EXISTS sp_dealer_ledger_summary$$
CREATE PROCEDURE sp_dealer_ledger_summary(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT COALESCE(SUM(debit_amount), 0) AS TotalDebit,
           COALESCE(SUM(credit_amount), 0) AS TotalCredit,
           COALESCE((
               SELECT balance
               FROM dealer_ledger
               WHERE company_id = p_company_id AND dealer_id = p_dealer_id
               ORDER BY id DESC
               LIMIT 1
           ), 0) AS CurrentBalance
    FROM dealer_ledger
    WHERE company_id = p_company_id AND dealer_id = p_dealer_id;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_ledger_add$$
CREATE PROCEDURE sp_dealer_ledger_add(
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

    SELECT COALESCE((
        SELECT balance
        FROM dealer_ledger
        WHERE company_id = p_company_id AND dealer_id = p_dealer_id
        ORDER BY id DESC
        LIMIT 1
    ), 0) INTO v_current_balance;

    SET v_current_balance = v_current_balance + COALESCE(p_debit_amount, 0) - COALESCE(p_credit_amount, 0);

    INSERT INTO dealer_ledger (
        company_id, dealer_id, transaction_date, transaction_type,
        reference_no, debit_amount, credit_amount, balance, remarks, created_by
    ) VALUES (
        p_company_id, p_dealer_id, p_transaction_date, p_transaction_type,
        p_reference_no, COALESCE(p_debit_amount, 0), COALESCE(p_credit_amount, 0),
        v_current_balance, p_remarks, p_user_id
    );

    INSERT INTO dealer_credit
        (company_id, dealer_id, credit_limit, available_credit, outstanding_amount, last_payment_date, updated_by)
    VALUES
        (p_company_id, p_dealer_id, 0, 0, v_current_balance,
         CASE WHEN p_credit_amount > 0 THEN p_transaction_date ELSE NULL END, p_user_id)
    ON DUPLICATE KEY UPDATE
        outstanding_amount = v_current_balance,
        available_credit = GREATEST(credit_limit - v_current_balance, 0),
        last_payment_date = CASE WHEN p_credit_amount > 0 THEN p_transaction_date ELSE last_payment_date END,
        updated_by = p_user_id;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_pricing_save$$
CREATE PROCEDURE sp_dealer_pricing_save(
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
    DECLARE v_id INT DEFAULT NULL;
    DECLARE v_old_discount DECIMAL(5,2) DEFAULT NULL;
    DECLARE v_old_fixed_price DECIMAL(18,2) DEFAULT NULL;

    SELECT id, discount_percentage, fixed_price
    INTO v_id, v_old_discount, v_old_fixed_price
    FROM dealer_pricing
    WHERE company_id = p_company_id
      AND dealer_id = p_dealer_id
      AND pricing_type = p_pricing_type
      AND (product_id = p_product_id OR (product_id IS NULL AND p_product_id IS NULL))
      AND (category_id = p_category_id OR (category_id IS NULL AND p_category_id IS NULL))
    LIMIT 1;

    IF v_id IS NULL THEN
        INSERT INTO dealer_pricing (
            company_id, dealer_id, product_id, category_id, pricing_type,
            discount_percentage, fixed_price, start_date, end_date, created_by, updated_by
        ) VALUES (
            p_company_id, p_dealer_id, p_product_id, p_category_id, p_pricing_type,
            p_discount_percentage, p_fixed_price, p_start_date, p_end_date, p_user_id, p_user_id
        );
        SET v_id = LAST_INSERT_ID();

        INSERT INTO dealer_pricing_history (
            company_id, dealer_id, product_id, category_id, pricing_type,
            old_discount_percentage, new_discount_percentage,
            old_fixed_price, new_fixed_price, changed_by,
            discount_percentage, fixed_price, start_date, end_date,
            action_type, created_by
        ) VALUES (
            p_company_id, p_dealer_id, p_product_id, p_category_id, p_pricing_type,
            NULL, p_discount_percentage, NULL, p_fixed_price, p_user_id,
            p_discount_percentage, p_fixed_price, p_start_date, p_end_date,
            'Added', p_user_id
        );
    ELSE
        UPDATE dealer_pricing
        SET discount_percentage = p_discount_percentage,
            fixed_price = p_fixed_price,
            start_date = p_start_date,
            end_date = p_end_date,
            updated_by = p_user_id
        WHERE id = v_id AND company_id = p_company_id;

        INSERT INTO dealer_pricing_history (
            company_id, dealer_id, product_id, category_id, pricing_type,
            old_discount_percentage, new_discount_percentage,
            old_fixed_price, new_fixed_price, changed_by,
            discount_percentage, fixed_price, start_date, end_date,
            action_type, created_by
        ) VALUES (
            p_company_id, p_dealer_id, p_product_id, p_category_id, p_pricing_type,
            v_old_discount, p_discount_percentage, v_old_fixed_price, p_fixed_price, p_user_id,
            p_discount_percentage, p_fixed_price, p_start_date, p_end_date,
            'Updated', p_user_id
        );
    END IF;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_pricing_list$$
CREATE PROCEDURE sp_dealer_pricing_list(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT dp.id AS Id,
           dp.company_id AS CompanyId,
           dp.dealer_id AS DealerId,
           dp.product_id AS ProductId,
           dp.category_id AS CategoryId,
           dp.pricing_type AS PricingType,
           dp.discount_percentage AS DiscountPercentage,
           dp.fixed_price AS FixedPrice,
           dp.start_date AS StartDate,
           dp.end_date AS EndDate,
           p.product_name AS ProductName,
           n.node_name AS CategoryName
    FROM dealer_pricing dp
    LEFT JOIN products p ON p.id = dp.product_id AND p.company_id = dp.company_id
    LEFT JOIN product_hierarchy_nodes n ON n.id = dp.category_id AND n.company_id = dp.company_id
    WHERE dp.company_id = p_company_id AND dp.dealer_id = p_dealer_id
    ORDER BY FIELD(dp.pricing_type, 'Product', 'Category', 'Global'), dp.id DESC;
END$$

DROP PROCEDURE IF EXISTS sp_dealer_pricing_history$$
CREATE PROCEDURE sp_dealer_pricing_history(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    SELECT h.id AS Id,
           h.company_id AS CompanyId,
           h.dealer_id AS DealerId,
           h.product_id AS ProductId,
           h.category_id AS CategoryId,
           h.pricing_type AS PricingType,
           h.discount_percentage AS DiscountPercentage,
           h.fixed_price AS FixedPrice,
           h.start_date AS StartDate,
           h.end_date AS EndDate,
           h.action_type AS ActionType,
           h.created_at AS CreatedAt,
           p.product_name AS ProductName,
           n.node_name AS CategoryName
    FROM dealer_pricing_history h
    LEFT JOIN products p ON p.id = h.product_id AND p.company_id = h.company_id
    LEFT JOIN product_hierarchy_nodes n ON n.id = h.category_id AND n.company_id = h.company_id
    WHERE h.company_id = p_company_id AND h.dealer_id = p_dealer_id
    ORDER BY h.created_at DESC, h.id DESC;
END$$

DROP PROCEDURE IF EXISTS sp_commerce_customer_report$$
CREATE PROCEDURE sp_commerce_customer_report(
    IN p_company_id INT,
    IN p_customer_id INT,
    IN p_status VARCHAR(20),
    IN p_city VARCHAR(100),
    IN p_state VARCHAR(100),
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT c.*
    FROM customers c
    WHERE c.company_id = p_company_id
      AND c.is_deleted = 0
      AND (p_customer_id IS NULL OR c.id = p_customer_id)
      AND (p_status IS NULL OR p_status = '' OR c.status = p_status)
      AND (p_from_date IS NULL OR c.created_at >= p_from_date)
      AND (p_to_date IS NULL OR c.created_at < DATE_ADD(p_to_date, INTERVAL 1 DAY))
      AND (p_city IS NULL OR p_city = '' OR EXISTS (
          SELECT 1 FROM customer_addresses a
          WHERE a.customer_id = c.id AND a.company_id = c.company_id
            AND a.is_deleted = 0 AND a.city = p_city
      ))
      AND (p_state IS NULL OR p_state = '' OR EXISTS (
          SELECT 1 FROM customer_addresses a
          WHERE a.customer_id = c.id AND a.company_id = c.company_id
            AND a.is_deleted = 0 AND a.state = p_state
      ))
    ORDER BY c.created_at DESC;
END$$

DROP PROCEDURE IF EXISTS sp_commerce_dealer_report$$
CREATE PROCEDURE sp_commerce_dealer_report(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_status VARCHAR(20),
    IN p_city VARCHAR(100),
    IN p_state VARCHAR(100),
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT d.*, dc.credit_limit, dc.available_credit, dc.outstanding_amount
    FROM dealers d
    LEFT JOIN dealer_credit dc ON dc.dealer_id = d.id AND dc.company_id = d.company_id
    WHERE d.company_id = p_company_id
      AND d.is_deleted = 0
      AND (p_dealer_id IS NULL OR d.id = p_dealer_id)
      AND (p_status IS NULL OR p_status = '' OR d.status = p_status)
      AND (p_from_date IS NULL OR d.created_at >= p_from_date)
      AND (p_to_date IS NULL OR d.created_at < DATE_ADD(p_to_date, INTERVAL 1 DAY))
      AND (p_city IS NULL OR p_city = '' OR EXISTS (
          SELECT 1 FROM dealer_addresses a
          WHERE a.dealer_id = d.id AND a.company_id = d.company_id
            AND a.is_deleted = 0 AND a.city = p_city
      ))
      AND (p_state IS NULL OR p_state = '' OR EXISTS (
          SELECT 1 FROM dealer_addresses a
          WHERE a.dealer_id = d.id AND a.company_id = d.company_id
            AND a.is_deleted = 0 AND a.state = p_state
      ))
    ORDER BY d.created_at DESC;
END$$

DROP PROCEDURE IF EXISTS sp_commerce_outstanding_report$$
CREATE PROCEDURE sp_commerce_outstanding_report(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_status VARCHAR(20),
    IN p_city VARCHAR(100),
    IN p_state VARCHAR(100),
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT *
    FROM (
        SELECT d.id AS DealerId,
               d.dealer_code AS DealerCode,
               d.dealer_name AS DealerName,
               d.contact_person AS ContactPerson,
               d.mobile AS Mobile,
               COALESCE(dc.credit_limit, 0) AS CreditLimit,
               COALESCE(dc.available_credit, 0) AS AvailableCredit,
               COALESCE(dc.outstanding_amount, 0) AS OutstandingAmount,
               COALESCE(dc.overdue_amount, 0) AS OverdueAmount,
               dc.last_payment_date AS LastPaymentDate,
               NULL AS LastOrderDate,
               COALESCE(DATEDIFF(CURRENT_DATE, dc.last_payment_date), 0) AS AgeingDays,
               CASE
                   WHEN COALESCE(dc.overdue_amount, 0) > 0 THEN 'Overdue'
                   WHEN COALESCE(dc.credit_limit, 0) > 0 AND dc.outstanding_amount >= dc.credit_limit THEN 'Credit Hold'
                   WHEN COALESCE(dc.credit_limit, 0) > 0 AND dc.outstanding_amount >= dc.credit_limit * 0.9 THEN 'Near Limit'
                   ELSE 'Good Standing'
               END AS Status
        FROM dealers d
        LEFT JOIN dealer_credit dc ON dc.dealer_id = d.id AND dc.company_id = d.company_id
        WHERE d.company_id = p_company_id
          AND d.is_deleted = 0
          AND (p_dealer_id IS NULL OR d.id = p_dealer_id)
          AND (p_from_date IS NULL OR d.created_at >= p_from_date)
          AND (p_to_date IS NULL OR d.created_at < DATE_ADD(p_to_date, INTERVAL 1 DAY))
          AND (p_city IS NULL OR p_city = '' OR EXISTS (
              SELECT 1 FROM dealer_addresses a
              WHERE a.dealer_id = d.id AND a.company_id = d.company_id
                AND a.is_deleted = 0 AND a.city = p_city
          ))
          AND (p_state IS NULL OR p_state = '' OR EXISTS (
              SELECT 1 FROM dealer_addresses a
              WHERE a.dealer_id = d.id AND a.company_id = d.company_id
                AND a.is_deleted = 0 AND a.state = p_state
          ))
    ) report
    WHERE p_status IS NULL OR p_status = '' OR report.Status = p_status
    ORDER BY report.OutstandingAmount DESC;
END$$

DROP PROCEDURE IF EXISTS sp_commerce_dealer_pricing_report$$
CREATE PROCEDURE sp_commerce_dealer_pricing_report(
    IN p_company_id INT,
    IN p_dealer_id INT,
    IN p_from_date DATE,
    IN p_to_date DATE
)
BEGIN
    SELECT dp.id AS Id,
           dp.company_id AS CompanyId,
           dp.dealer_id AS DealerId,
           dp.product_id AS ProductId,
           dp.category_id AS CategoryId,
           dp.pricing_type AS PricingType,
           dp.discount_percentage AS DiscountPercentage,
           dp.fixed_price AS FixedPrice,
           dp.start_date AS StartDate,
           dp.end_date AS EndDate,
           p.product_name AS ProductName,
           n.node_name AS CategoryName
    FROM dealer_pricing dp
    LEFT JOIN products p ON p.id = dp.product_id AND p.company_id = dp.company_id
    LEFT JOIN product_hierarchy_nodes n ON n.id = dp.category_id AND n.company_id = dp.company_id
    WHERE dp.company_id = p_company_id
      AND (p_dealer_id IS NULL OR dp.dealer_id = p_dealer_id)
      AND (p_from_date IS NULL OR dp.created_at >= p_from_date)
      AND (p_to_date IS NULL OR dp.created_at < DATE_ADD(p_to_date, INTERVAL 1 DAY))
    ORDER BY dp.updated_at DESC, dp.id DESC;
END$$

DROP PROCEDURE IF EXISTS sp_outstanding_report$$
CREATE PROCEDURE sp_outstanding_report(IN p_company_id INT)
BEGIN
    CALL sp_commerce_outstanding_report(p_company_id, NULL, NULL, NULL, NULL, NULL, NULL);
END$$

DROP PROCEDURE IF EXISTS sp_dealer_outstanding_detail$$
CREATE PROCEDURE sp_dealer_outstanding_detail(IN p_company_id INT, IN p_dealer_id INT)
BEGIN
    CALL sp_commerce_outstanding_report(p_company_id, p_dealer_id, NULL, NULL, NULL, NULL, NULL);
END$$

DROP PROCEDURE IF EXISTS sp_dealer_outstanding_summary$$
CREATE PROCEDURE sp_dealer_outstanding_summary(IN p_company_id INT)
BEGIN
    SELECT COALESCE(SUM(outstanding_amount), 0) AS TotalOutstanding,
           COALESCE(SUM(overdue_amount), 0) AS TotalOverdue
    FROM dealer_credit
    WHERE company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS sp_customer_dealer_dashboard$$
CREATE PROCEDURE sp_customer_dealer_dashboard(IN p_company_id INT)
BEGIN
    SELECT
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND is_deleted = 0) AS TotalCustomers,
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND status = 'Active' AND is_deleted = 0) AS ActiveCustomers,
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND status = 'Blocked' AND is_deleted = 0) AS BlockedCustomers,
        (SELECT COUNT(*) FROM dealers WHERE company_id = p_company_id AND is_deleted = 0) AS TotalDealers,
        (SELECT COUNT(*) FROM dealers WHERE company_id = p_company_id AND status = 'Active' AND is_deleted = 0) AS ActiveDealers,
        (SELECT COALESCE(SUM(outstanding_amount), 0) FROM dealer_credit WHERE company_id = p_company_id) AS OutstandingAmount,
        (SELECT COALESCE(SUM(overdue_amount), 0) FROM dealer_credit WHERE company_id = p_company_id) AS OverdueAmount,
        (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id AND is_deleted = 0
            AND YEAR(created_at) = YEAR(CURRENT_DATE) AND MONTH(created_at) = MONTH(CURRENT_DATE)) AS NewCustomersThisMonth,
        (SELECT COUNT(*) FROM dealers WHERE company_id = p_company_id AND is_deleted = 0
            AND YEAR(created_at) = YEAR(CURRENT_DATE) AND MONTH(created_at) = MONTH(CURRENT_DATE)) AS NewDealersThisMonth;
END$$

DROP PROCEDURE IF EXISTS sp_customer_growth_chart$$
CREATE PROCEDURE sp_customer_growth_chart(IN p_company_id INT)
BEGIN
    SELECT DATE_FORMAT(created_at, '%b %Y') AS Month,
           COUNT(*) AS Count,
           0 AS Amount
    FROM customers
    WHERE company_id = p_company_id
      AND is_deleted = 0
      AND created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
    GROUP BY YEAR(created_at), MONTH(created_at), DATE_FORMAT(created_at, '%b %Y')
    ORDER BY YEAR(created_at), MONTH(created_at);
END$$

DROP PROCEDURE IF EXISTS sp_dealer_growth_chart$$
CREATE PROCEDURE sp_dealer_growth_chart(IN p_company_id INT)
BEGIN
    SELECT DATE_FORMAT(created_at, '%b %Y') AS Month,
           COUNT(*) AS Count,
           0 AS Amount
    FROM dealers
    WHERE company_id = p_company_id
      AND is_deleted = 0
      AND created_at >= DATE_SUB(CURRENT_DATE, INTERVAL 6 MONTH)
    GROUP BY YEAR(created_at), MONTH(created_at), DATE_FORMAT(created_at, '%b %Y')
    ORDER BY YEAR(created_at), MONTH(created_at);
END$$

DROP PROCEDURE IF EXISTS sp_outstanding_trend$$
CREATE PROCEDURE sp_outstanding_trend(IN p_company_id INT)
BEGIN
    SELECT DATE_FORMAT(CURRENT_DATE, '%b %Y') AS Month,
           0 AS Count,
           COALESCE(SUM(outstanding_amount), 0) AS Amount
    FROM dealer_credit
    WHERE company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS sp_top_dealers$$
CREATE PROCEDURE sp_top_dealers(IN p_company_id INT)
BEGIN
    SELECT d.id AS Id,
           d.dealer_code AS Code,
           d.dealer_name AS Name,
           COALESCE(dc.outstanding_amount, 0) AS Value
    FROM dealers d
    LEFT JOIN dealer_credit dc ON dc.dealer_id = d.id AND dc.company_id = d.company_id
    WHERE d.company_id = p_company_id AND d.is_deleted = 0
    ORDER BY Value DESC, d.dealer_name
    LIMIT 5;
END$$

DROP PROCEDURE IF EXISTS sp_top_customers$$
CREATE PROCEDURE sp_top_customers(IN p_company_id INT)
BEGIN
    SELECT c.id AS Id,
           c.customer_code AS Code,
           c.customer_name AS Name,
           COUNT(a.id) AS Value
    FROM customers c
    LEFT JOIN customer_activities a ON a.customer_id = c.id AND a.company_id = c.company_id
    WHERE c.company_id = p_company_id AND c.is_deleted = 0
    GROUP BY c.id, c.customer_code, c.customer_name
    ORDER BY Value DESC, c.customer_name
    LIMIT 5;
END$$

DELIMITER ;
