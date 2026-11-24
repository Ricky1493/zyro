-- =====================================================================================
-- Phase 5: Orders & Dispatch Management Tables
-- =====================================================================================

-- ── 1. ORDERS TABLE ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    order_number VARCHAR(50) NOT NULL,
    order_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    order_source VARCHAR(50) NOT NULL, -- Customer Website, Dealer Website, Sales Executive, Company Admin, API
    order_type VARCHAR(50) NOT NULL, -- Customer Order, Dealer Order, Order On Behalf, Internal Order
    customer_id INT UNSIGNED NULL,
    dealer_id INT UNSIGNED NULL,
    sales_executive_id INT UNSIGNED NULL, -- points to employee_id (users table)
    billing_address_id INT UNSIGNED NULL, -- points to order_addresses
    shipping_address_id INT UNSIGNED NULL, -- points to order_addresses
    payment_mode VARCHAR(50) NOT NULL, -- Cash, UPI, Card, Net Banking, COD, Dealer Credit, Offline Payment
    order_status VARCHAR(50) NOT NULL DEFAULT 'Draft', -- Draft, New, Pending Approval, Approved, Processing, Partially Dispatched, Dispatched, Delivered, Cancelled, Rejected
    remarks TEXT,
    total_qty INT NOT NULL DEFAULT 0,
    total_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    tax_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    shipping_charge DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    net_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00,
    created_by_employee INT UNSIGNED NULL, -- Employee ID creating this on behalf of someone
    created_on_behalf_of VARCHAR(50) NULL, -- Customer, Dealer
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    is_deleted TINYINT(1) DEFAULT 0,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    UNIQUE KEY uq_order_number (company_id, order_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. ORDER ADDRESSES TABLE ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_addresses (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    address_type VARCHAR(50) NOT NULL, -- Billing, Shipping
    contact_person VARCHAR(255),
    mobile VARCHAR(20),
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    landmark VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    country VARCHAR(100) DEFAULT 'India',
    pincode VARCHAR(20),
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 3. ORDER ITEMS TABLE ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    quantity INT NOT NULL,
    rate DECIMAL(18,2) NOT NULL,
    discount DECIMAL(18,2) NOT NULL DEFAULT 0.00, -- discount amount per item or total? Let's say discount amount per unit
    tax DECIMAL(18,2) NOT NULL DEFAULT 0.00, -- tax percentage or amount per unit? Let's say tax amount per unit
    amount DECIMAL(18,2) NOT NULL DEFAULT 0.00, -- gross amount (qty * rate)
    net_amount DECIMAL(18,2) NOT NULL DEFAULT 0.00, -- (gross - discount) + tax
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 4. ORDER STATUS HISTORY TABLE ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_status_history (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    old_status VARCHAR(50) NULL,
    new_status VARCHAR(50) NOT NULL,
    changed_by INT UNSIGNED, -- user_id (Company Admin / Employee / Customer / Dealer)
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    remarks TEXT,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 5. DISPATCH HEADERS TABLE ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dispatch_headers (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    dispatch_number VARCHAR(50) NOT NULL,
    order_id INT UNSIGNED NOT NULL,
    dispatch_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    courier_name VARCHAR(150),
    tracking_number VARCHAR(150),
    remarks TEXT,
    status VARCHAR(50) NOT NULL DEFAULT 'Dispatched', -- Dispatched, Delivered, Cancelled
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    is_deleted TINYINT(1) DEFAULT 0,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    UNIQUE KEY uq_dispatch_number (company_id, dispatch_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 6. DISPATCH ITEMS TABLE ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS dispatch_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    dispatch_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    quantity_dispatched INT NOT NULL,
    FOREIGN KEY (dispatch_id) REFERENCES dispatch_headers(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 7. RETURNS TABLE ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS returns (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    return_number VARCHAR(50) NOT NULL,
    order_id INT UNSIGNED NOT NULL,
    return_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) NOT NULL DEFAULT 'Pending Approval', -- Pending Approval, Approved, Rejected, Completed
    remarks TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    is_deleted TINYINT(1) DEFAULT 0,
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    UNIQUE KEY uq_return_number (company_id, return_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 8. RETURN ITEMS TABLE ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS return_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    return_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    quantity_returned INT NOT NULL,
    remarks TEXT,
    FOREIGN KEY (return_id) REFERENCES returns(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
