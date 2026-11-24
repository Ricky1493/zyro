-- Rename id to address_id and add missing columns
ALTER TABLE customer_addresses 
CHANGE COLUMN id address_id INT UNSIGNED AUTO_INCREMENT,
ADD COLUMN alternate_mobile VARCHAR(20) AFTER mobile,
ADD COLUMN email VARCHAR(255) AFTER alternate_mobile,
ADD COLUMN gst_number VARCHAR(50) AFTER email;

ALTER TABLE dealer_addresses 
CHANGE COLUMN id address_id INT UNSIGNED AUTO_INCREMENT,
ADD COLUMN alternate_mobile VARCHAR(20) AFTER mobile,
ADD COLUMN email VARCHAR(255) AFTER alternate_mobile,
ADD COLUMN gst_number VARCHAR(50) AFTER email;

-- Prepare order_addresses table for Phase 5 Orders
CREATE TABLE IF NOT EXISTS order_addresses (
    order_address_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    address_type VARCHAR(50),
    contact_person VARCHAR(255),
    mobile VARCHAR(20),
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(20)
);
