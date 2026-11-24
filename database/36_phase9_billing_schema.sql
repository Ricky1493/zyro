-- ============================================================
-- PHASE 9: BILLING, RETAIL POS & ACCOUNTING MODULE SCHEMA
-- ============================================================

-- 1. Super Admin Module Configuration
ALTER TABLE company_modules 
ADD COLUMN IF NOT EXISTS billing_enabled TINYINT(1) NOT NULL DEFAULT 0;

-- 2. Additive Billing Columns to Existing Products Master
ALTER TABLE products
ADD COLUMN IF NOT EXISTS barcode              VARCHAR(100)    NULL AFTER sku,
ADD COLUMN IF NOT EXISTS hsn_sac_code         VARCHAR(20)     NULL AFTER barcode,
ADD COLUMN IF NOT EXISTS gst_rate             DECIMAL(5,2)    NOT NULL DEFAULT 18.00 AFTER hsn_sac_code,
ADD COLUMN IF NOT EXISTS is_tax_inclusive     TINYINT(1)      NOT NULL DEFAULT 0 AFTER gst_rate,
ADD COLUMN IF NOT EXISTS purchase_price       DECIMAL(12,2)   NULL AFTER selling_price,
ADD COLUMN IF NOT EXISTS wholesale_price      DECIMAL(12,2)   NULL AFTER purchase_price,
ADD COLUMN IF NOT EXISTS min_selling_price    DECIMAL(12,2)   NULL AFTER wholesale_price,
ADD COLUMN IF NOT EXISTS base_unit            VARCHAR(50)     NOT NULL DEFAULT 'Pcs' AFTER min_selling_price;

-- Index for fast POS barcode scanner lookups
CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(company_id, barcode);
CREATE INDEX IF NOT EXISTS idx_products_hsn ON products(company_id, hsn_sac_code);

-- ============================================================
-- 3. FINANCIAL YEARS & DOCUMENT AUTO-SEQUENCING
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_financial_years (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    fy_name VARCHAR(50) NOT NULL, -- e.g. '2026-2027'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    is_closed TINYINT(1) NOT NULL DEFAULT 0,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_bfy_company (company_id, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_document_sequences (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    document_type VARCHAR(50) NOT NULL, -- 'POS', 'INV', 'EST', 'PO', 'BILL', 'CN', 'DN', 'JV', 'REC', 'PAY'
    prefix VARCHAR(20) NOT NULL,        -- e.g. 'POS-', 'INV-2627-', 'BILL-'
    next_number INT UNSIGNED NOT NULL DEFAULT 1,
    padding INT UNSIGNED NOT NULL DEFAULT 4, -- e.g. 4 -> 0001
    suffix VARCHAR(20) NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bill_doc_seq (company_id, document_type),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. TAX RATES MASTER
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_tax_rates (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    tax_name VARCHAR(100) NOT NULL,   -- 'GST 0%', 'GST 5%', 'GST 12%', 'GST 18%', 'GST 28%'
    rate_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cgst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    sgst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    igst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cess_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. PARTIES MASTER: CUSTOMERS & SUPPLIERS
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_customers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    customer_code VARCHAR(50) NULL,
    customer_name VARCHAR(200) NOT NULL,
    customer_type VARCHAR(20) NOT NULL DEFAULT 'Retail', -- 'Retail', 'Wholesale'
    mobile VARCHAR(20) NULL,
    email VARCHAR(150) NULL,
    gstin VARCHAR(20) NULL,
    pan VARCHAR(20) NULL,
    billing_address TEXT NULL,
    shipping_address TEXT NULL,
    city VARCHAR(100) NULL,
    state_code VARCHAR(10) NULL, -- GST 2-digit state code (e.g. '07' for Delhi, '27' for MH)
    place_of_supply VARCHAR(100) NULL,
    credit_limit DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    credit_days INT NOT NULL DEFAULT 0,
    opening_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    current_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_bc_company_type (company_id, customer_type, is_active),
    INDEX idx_bc_mobile (company_id, mobile),
    INDEX idx_bc_gstin (company_id, gstin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_suppliers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    supplier_code VARCHAR(50) NULL,
    supplier_name VARCHAR(200) NOT NULL,
    contact_person VARCHAR(150) NULL,
    mobile VARCHAR(20) NULL,
    email VARCHAR(150) NULL,
    gstin VARCHAR(20) NULL,
    pan VARCHAR(20) NULL,
    address TEXT NULL,
    city VARCHAR(100) NULL,
    state_code VARCHAR(10) NULL,
    bank_name VARCHAR(150) NULL,
    account_no VARCHAR(50) NULL,
    ifsc VARCHAR(20) NULL,
    payment_terms_days INT NOT NULL DEFAULT 30,
    opening_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    current_balance DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_bs_company (company_id, is_active),
    INDEX idx_bs_mobile (company_id, mobile),
    INDEX idx_bs_gstin (company_id, gstin)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. POS SHIFTS (CASHIER DRAWER RECONCILIATION)
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_pos_shifts (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    cashier_user_id INT UNSIGNED NOT NULL,
    opened_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    closed_at DATETIME NULL,
    opening_cash DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    closing_cash DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    cash_sales_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    upi_sales_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    card_sales_total DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    difference_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    status VARCHAR(20) NOT NULL DEFAULT 'Open', -- 'Open', 'Closed'
    notes TEXT NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    INDEX idx_bps_company_status (company_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 7. SALES INVOICES (RETAIL POS & WHOLESALE TAX INVOICES)
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_sales_invoices (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    fy_id INT UNSIGNED NULL,
    pos_shift_id INT UNSIGNED NULL,
    invoice_no VARCHAR(100) NOT NULL,
    customer_id INT UNSIGNED NULL,
    customer_name VARCHAR(200) NOT NULL DEFAULT 'Walk-in Customer',
    customer_mobile VARCHAR(20) NULL,
    customer_gstin VARCHAR(20) NULL,
    invoice_type VARCHAR(30) NOT NULL DEFAULT 'POS', -- 'POS', 'TaxInvoice', 'BillOfSupply', 'Quotation'
    invoice_date DATE NOT NULL,
    due_date DATE NULL,
    place_of_supply VARCHAR(100) NULL,
    total_taxable_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_cgst DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_sgst DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_igst DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_cess DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    round_off DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    grand_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    balance_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'Paid', -- 'Paid', 'Partial', 'Unpaid'
    payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash', -- 'Cash', 'UPI', 'Card', 'Bank', 'Credit', 'Split'
    status VARCHAR(20) NOT NULL DEFAULT 'Posted',       -- 'Draft', 'Posted', 'Cancelled'
    remarks TEXT NULL,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bsi_invoice_no (company_id, invoice_no),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (customer_id) REFERENCES bill_customers(id) ON DELETE SET NULL,
    INDEX idx_bsi_comp_date (company_id, invoice_date),
    INDEX idx_bsi_customer (company_id, customer_id),
    INDEX idx_bsi_status (company_id, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_sales_invoice_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    invoice_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) NULL,
    barcode VARCHAR(100) NULL,
    hsn_code VARCHAR(20) NULL,
    quantity DECIMAL(14,4) NOT NULL DEFAULT 1.0000,
    unit VARCHAR(50) NOT NULL DEFAULT 'Pcs',
    unit_price DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    discount_percent DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    discount_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    taxable_value DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cgst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    sgst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    igst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    cess_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    PRIMARY KEY (id),
    FOREIGN KEY (invoice_id) REFERENCES bill_sales_invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    INDEX idx_bsii_invoice (invoice_id),
    INDEX idx_bsii_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 8. PURCHASES & VENDOR BILLS
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_purchase_bills (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    warehouse_id INT UNSIGNED NOT NULL,
    fy_id INT UNSIGNED NULL,
    bill_no VARCHAR(100) NOT NULL,
    supplier_bill_no VARCHAR(100) NULL,
    supplier_id INT UNSIGNED NOT NULL,
    supplier_name VARCHAR(200) NOT NULL,
    bill_date DATE NOT NULL,
    due_date DATE NULL,
    total_taxable_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_cgst DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_sgst DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_igst DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    round_off DECIMAL(6,2) NOT NULL DEFAULT 0.00,
    grand_total DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    paid_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    balance_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    payment_status VARCHAR(20) NOT NULL DEFAULT 'Unpaid',
    status VARCHAR(20) NOT NULL DEFAULT 'Posted', -- 'Draft', 'Posted', 'Cancelled'
    remarks TEXT NULL,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bpb_bill_no (company_id, bill_no),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES warehouses(id) ON DELETE CASCADE,
    FOREIGN KEY (supplier_id) REFERENCES bill_suppliers(id) ON DELETE RESTRICT,
    INDEX idx_bpb_comp_date (company_id, bill_date),
    INDEX idx_bpb_supplier (company_id, supplier_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_purchase_bill_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    bill_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NOT NULL,
    item_name VARCHAR(255) NOT NULL,
    hsn_code VARCHAR(20) NULL,
    quantity DECIMAL(14,4) NOT NULL DEFAULT 1.0000,
    unit VARCHAR(50) NOT NULL DEFAULT 'Pcs',
    purchase_rate DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    taxable_value DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    gst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cgst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    cgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    sgst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    sgst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    igst_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    igst_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    total_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    PRIMARY KEY (id),
    FOREIGN KEY (bill_id) REFERENCES bill_purchase_bills(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    INDEX idx_bpbi_bill (bill_id),
    INDEX idx_bpbi_product (product_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 9. DOUBLE-ENTRY ACCOUNTING ENGINE (CHART OF ACCOUNTS & VOUCHERS)
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_account_groups (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    parent_group_id INT UNSIGNED NULL,
    group_name VARCHAR(100) NOT NULL,
    nature ENUM('Asset', 'Liability', 'Equity', 'Revenue', 'Expense') NOT NULL,
    is_system TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_chart_of_accounts (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    group_id INT UNSIGNED NOT NULL,
    account_code VARCHAR(50) NOT NULL,
    account_name VARCHAR(200) NOT NULL,
    account_type VARCHAR(50) NOT NULL DEFAULT 'General', -- 'Cash', 'Bank', 'Customer', 'Supplier', 'Tax', 'Revenue', 'Expense'
    opening_debit DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    opening_credit DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    current_debit DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    current_credit DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    is_system TINYINT(1) NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bcoa_code (company_id, account_code),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (group_id) REFERENCES bill_account_groups(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_vouchers (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    fy_id INT UNSIGNED NULL,
    voucher_no VARCHAR(100) NOT NULL,
    voucher_type VARCHAR(30) NOT NULL, -- 'Sales', 'Purchase', 'Payment', 'Receipt', 'Journal', 'Contra'
    voucher_date DATE NOT NULL,
    reference_type VARCHAR(50) NULL,   -- 'SalesInvoice', 'PurchaseBill', 'DirectPayment'
    reference_id INT UNSIGNED NULL,
    narration TEXT NULL,
    total_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    is_posted TINYINT(1) NOT NULL DEFAULT 1,
    posted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bv_voucher_no (company_id, voucher_no),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    INDEX idx_bv_comp_date (company_id, voucher_date),
    INDEX idx_bv_ref (company_id, reference_type, reference_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_voucher_entries (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    voucher_id INT UNSIGNED NOT NULL,
    account_id INT UNSIGNED NOT NULL,
    debit_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    credit_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    entry_narration VARCHAR(255) NULL,
    PRIMARY KEY (id),
    FOREIGN KEY (voucher_id) REFERENCES bill_vouchers(id) ON DELETE CASCADE,
    FOREIGN KEY (account_id) REFERENCES bill_chart_of_accounts(id) ON DELETE RESTRICT,
    INDEX idx_bve_voucher (voucher_id),
    INDEX idx_bve_account (account_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 10. PAYMENTS, RECEIPTS & INVOICE ALLOCATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS bill_payments (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    payment_no VARCHAR(100) NOT NULL,
    payment_type VARCHAR(20) NOT NULL, -- 'Receipt' (Customer), 'Payment' (Supplier), 'Expense'
    party_type VARCHAR(20) NOT NULL,    -- 'Customer', 'Supplier', 'Other'
    party_id INT UNSIGNED NULL,
    payment_date DATE NOT NULL,
    amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    payment_method VARCHAR(30) NOT NULL DEFAULT 'Cash', -- 'Cash', 'UPI', 'Bank', 'Cheque', 'Card'
    bank_account_id INT UNSIGNED NULL,
    reference_txn_no VARCHAR(100) NULL, -- UTR, Cheque No
    remarks TEXT NULL,
    allocated_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    unallocated_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    created_by INT UNSIGNED NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_bp_payment_no (company_id, payment_no),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS bill_payment_allocations (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    payment_id INT UNSIGNED NOT NULL,
    document_type VARCHAR(30) NOT NULL, -- 'SalesInvoice', 'PurchaseBill'
    document_id INT UNSIGNED NOT NULL,
    allocated_amount DECIMAL(14,2) NOT NULL DEFAULT 0.00,
    allocated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    FOREIGN KEY (payment_id) REFERENCES bill_payments(id) ON DELETE CASCADE,
    INDEX idx_bpa_doc (document_type, document_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 11. DEFAULT DATA SEEDING (TAX RATES & DOCUMENT SEQUENCES)
-- ============================================================
-- Auto seed standard GST rates for Demo Company (ID: 1)
INSERT IGNORE INTO bill_tax_rates (company_id, tax_name, rate_percent, cgst_rate, sgst_rate, igst_rate, cess_rate) VALUES
(1, 'GST 0%', 0.00, 0.00, 0.00, 0.00, 0.00),
(1, 'GST 5%', 5.00, 2.50, 2.50, 5.00, 0.00),
(1, 'GST 12%', 12.00, 6.00, 6.00, 12.00, 0.00),
(1, 'GST 18%', 18.00, 9.00, 9.00, 18.00, 0.00),
(1, 'GST 28%', 28.00, 14.00, 14.00, 28.00, 0.00);

-- Auto seed document numbering sequences for Demo Company (ID: 1)
INSERT IGNORE INTO bill_document_sequences (company_id, document_type, prefix, next_number, padding) VALUES
(1, 'POS', 'POS-', 1, 5),
(1, 'INV', 'INV-2627-', 1, 5),
(1, 'BILL', 'BILL-', 1, 5),
(1, 'EST', 'EST-', 1, 4),
(1, 'CN', 'CN-', 1, 4),
(1, 'DN', 'DN-', 1, 4),
(1, 'JV', 'JV-', 1, 5),
(1, 'REC', 'REC-', 1, 5),
(1, 'PAY', 'PAY-', 1, 5);

-- Auto seed Financial Year 2026-2027
INSERT IGNORE INTO bill_financial_years (company_id, fy_name, start_date, end_date, is_closed, is_active) VALUES
(1, 'FY 2026-2027', '2026-04-01', '2027-03-31', 0, 1);
