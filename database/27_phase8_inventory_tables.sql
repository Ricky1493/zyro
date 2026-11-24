USE admin_zyro;

-- =====================================================================================
-- Phase 8: Inventory Management & Stock Control Tables
-- =====================================================================================

CREATE TABLE IF NOT EXISTS inventory_settings (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    inv_management TINYINT(1) DEFAULT 1,
    inv_negative_stock TINYINT(1) DEFAULT 0,
    inv_multi_warehouse TINYINT(1) DEFAULT 0,
    inv_stock_reservation TINYINT(1) DEFAULT 0,
    inv_batch_tracking TINYINT(1) DEFAULT 0,
    inv_serial_tracking TINYINT(1) DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_inventory_settings_company (company_id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS warehouses (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_code VARCHAR(50) NOT NULL,
    warehouse_name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100),
    mobile VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    status VARCHAR(50) DEFAULT 'Active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_code VARCHAR(50) NOT NULL,
    warehouse_name VARCHAR(150) NOT NULL,
    contact_person VARCHAR(100),
    mobile VARCHAR(20),
    email VARCHAR(100),
    address TEXT,
    status VARCHAR(50) DEFAULT 'Active',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_warehouses_code_company (company_id, warehouse_code),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS warehouse_stock (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    available_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    reserved_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    defective_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    last_opening_rate DECIMAL(18,2) DEFAULT 0,
    variant_key INT UNSIGNED NOT NULL DEFAULT 0,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_warehouse_stock (warehouse_id, product_id, variant_key),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    transaction_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    warehouse_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    transaction_type VARCHAR(50) NOT NULL, -- 'Opening Stock', 'Purchase', 'Stock Adjustment', 'Stock Transfer', 'Sales Dispatch', 'Customer Return', 'Dealer Return', 'Manual Adjustment'
    reference_number VARCHAR(100), -- E.g., Order No, Dispatch No, Adjustment No
    in_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    out_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    balance_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    rate DECIMAL(18,2) DEFAULT 0,
    remarks TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    PRIMARY KEY (id),
    INDEX ix_stock_ledger_company_date (company_id, transaction_date),
    INDEX ix_stock_ledger_item (company_id, warehouse_id, product_id, variant_id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_adjustments (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    adjustment_number VARCHAR(50) NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    system_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    physical_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    adjustment_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    reason VARCHAR(100), -- 'Damage', 'Lost', 'Audit Difference'
    remarks TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_stock_adj_num (company_id, adjustment_number),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_transfer_headers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    transfer_number VARCHAR(50) NOT NULL,
    from_warehouse_id INT UNSIGNED NOT NULL,
    to_warehouse_id INT UNSIGNED NOT NULL,
    transfer_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(50) DEFAULT 'Completed', -- 'Pending', 'In Transit', 'Completed'
    remarks TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    PRIMARY KEY (id),
    UNIQUE KEY uq_stock_transfer_num (company_id, transfer_number),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (from_warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (to_warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_transfer_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    transfer_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    quantity DECIMAL(18,4) NOT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (transfer_id) REFERENCES stock_transfer_headers(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stock_reservations (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    order_id INT UNSIGNED NOT NULL,
    reference_number VARCHAR(100) NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    reserved_qty DECIMAL(18,4) NOT NULL,
    released_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    status VARCHAR(50) DEFAULT 'Reserved', -- 'Reserved', 'Fulfilled', 'Released', 'Cancelled'
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED NULL,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED NULL,
    PRIMARY KEY (id),
    INDEX ix_stock_reservation_order (company_id, order_id, status),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS batch_master (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    warehouse_id INT UNSIGNED NULL,
    batch_number VARCHAR(100) NOT NULL,
    mfg_date DATE NULL,
    exp_date DATE NULL,
    initial_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    available_qty DECIMAL(18,4) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_batch_number (company_id, product_id, variant_id, batch_number),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS serial_numbers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    variant_id INT UNSIGNED NULL,
    batch_id INT UNSIGNED NULL,
    serial_number VARCHAR(150) NOT NULL,
    status VARCHAR(50) DEFAULT 'Available', -- 'Available', 'Reserved', 'Dispatched', 'Returned'
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_serial_number (company_id, serial_number),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL,
    FOREIGN KEY (batch_id) REFERENCES batch_master(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Existing Phase 5 tables are reused by Phase 8. These additive columns let
-- dispatches and returns point to a warehouse without regenerating Phase 5.
ALTER TABLE dispatch_headers
    ADD COLUMN IF NOT EXISTS warehouse_id INT UNSIGNED NULL AFTER order_id;

ALTER TABLE returns
    ADD COLUMN IF NOT EXISTS warehouse_id INT UNSIGNED NULL AFTER order_id;

ALTER TABLE return_items
    ADD COLUMN IF NOT EXISTS `condition` VARCHAR(50) NULL AFTER quantity_returned;

-- Idempotent upgrades for databases that already created the early Phase 8 tables.
-- Add scalar columns (safe on all MySQL/MariaDB versions)
ALTER TABLE warehouse_stock
    ADD COLUMN IF NOT EXISTS reserved_qty DECIMAL(18,4) NOT NULL DEFAULT 0 AFTER available_qty,
    ADD COLUMN IF NOT EXISTS defective_qty DECIMAL(18,4) NOT NULL DEFAULT 0 AFTER reserved_qty,
    ADD COLUMN IF NOT EXISTS last_opening_rate DECIMAL(18,2) DEFAULT 0 AFTER defective_qty;

-- Add variant_key as a plain INT column (avoids GENERATED ALWAYS AS COALESCE incompatibility)
SET @add_vk = IF(
    NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = DATABASE()
          AND table_name = 'warehouse_stock'
          AND column_name = 'variant_key'
    ),
    'ALTER TABLE warehouse_stock ADD COLUMN variant_key INT UNSIGNED NOT NULL DEFAULT 0',
    'SELECT 1'
);
PREPARE stmt FROM @add_vk;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Backfill variant_key for existing rows
UPDATE warehouse_stock SET variant_key = COALESCE(variant_id, 0) WHERE variant_key = 0;

ALTER TABLE stock_reservations
    ADD COLUMN IF NOT EXISTS reference_number VARCHAR(100) NULL AFTER order_id,
    ADD COLUMN IF NOT EXISTS released_qty DECIMAL(18,4) NOT NULL DEFAULT 0 AFTER reserved_qty,
    ADD COLUMN IF NOT EXISTS created_by INT UNSIGNED NULL AFTER created_at,
    ADD COLUMN IF NOT EXISTS updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP AFTER created_by,
    ADD COLUMN IF NOT EXISTS updated_by INT UNSIGNED NULL AFTER updated_at;

ALTER TABLE batch_master
    ADD COLUMN IF NOT EXISTS warehouse_id INT UNSIGNED NULL AFTER variant_id;

SET @drop_ws_uq = IF(
    EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = 'warehouse_stock'
          AND index_name = 'uq_warehouse_stock'
    ),
    'ALTER TABLE warehouse_stock DROP INDEX uq_warehouse_stock',
    'SELECT 1'
);
PREPARE stmt FROM @drop_ws_uq;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

ALTER TABLE warehouse_stock
    ADD UNIQUE KEY uq_warehouse_stock (warehouse_id, product_id, variant_key);

SET @add_dispatch_wh_idx = IF(
    EXISTS (
        SELECT 1 FROM information_schema.statistics
        WHERE table_schema = DATABASE()
          AND table_name = 'dispatch_headers'
          AND index_name = 'ix_dispatch_warehouse'
    ),
    'SELECT 1',
    'ALTER TABLE dispatch_headers ADD INDEX ix_dispatch_warehouse (company_id, warehouse_id)'
);
PREPARE stmt FROM @add_dispatch_wh_idx;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
