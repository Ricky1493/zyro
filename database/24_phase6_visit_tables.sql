USE admin_zyro;

-- =====================================================================================
-- Phase 6: Field Sales & Visit Management Tables
-- =====================================================================================

-- ── 1. BEAT PLANS ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS beat_plans (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    beat_name VARCHAR(150) NOT NULL,
    sales_executive_id INT UNSIGNED NOT NULL, -- Employee ID
    area VARCHAR(150),
    route VARCHAR(150),
    day_of_week VARCHAR(20), -- e.g., 'Monday', 'Tuesday'
    status VARCHAR(50) DEFAULT 'Active',
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    
    PRIMARY KEY (id),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (sales_executive_id) REFERENCES company_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ── 2. BEAT PLAN ITEMS ───────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS beat_plan_items (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    beat_plan_id INT UNSIGNED NOT NULL,
    sequence_number INT NOT NULL DEFAULT 0,
    dealer_id INT UNSIGNED NULL,
    customer_id INT UNSIGNED NULL,
    visit_frequency VARCHAR(50), -- e.g., 'Weekly', 'Bi-Weekly', 'Monthly'
    
    PRIMARY KEY (id),
    FOREIGN KEY (beat_plan_id) REFERENCES beat_plans(id) ON DELETE CASCADE,
    FOREIGN KEY (dealer_id) REFERENCES dealers(id) ON DELETE SET NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 3. VISITS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visits (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    company_id INT UNSIGNED NOT NULL,
    visit_number VARCHAR(50) NOT NULL,
    employee_id INT UNSIGNED NOT NULL,
    visit_date DATE NOT NULL,
    visit_time TIME,
    
    visit_type VARCHAR(50) NOT NULL, -- 'Lead Visit', 'Customer Visit', 'Dealer Visit'
    lead_id INT UNSIGNED NULL,
    customer_id INT UNSIGNED NULL,
    dealer_id INT UNSIGNED NULL,
    
    purpose VARCHAR(100), -- 'Order Collection', 'Product Demo', etc.
    priority VARCHAR(50) DEFAULT 'Medium', -- 'Low', 'Medium', 'High', 'Urgent'
    status VARCHAR(50) DEFAULT 'Planned', -- 'Planned', 'In Progress', 'Completed', 'Cancelled', 'Missed'
    
    remarks TEXT,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    updated_by INT UNSIGNED,
    is_deleted TINYINT(1) DEFAULT 0,
    
    PRIMARY KEY (id),
    UNIQUE KEY uq_visit_number_company (company_id, visit_number),
    FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    FOREIGN KEY (employee_id) REFERENCES company_users(id) ON DELETE CASCADE,
    FOREIGN KEY (lead_id) REFERENCES crm_leads(id) ON DELETE SET NULL,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
    FOREIGN KEY (dealer_id) REFERENCES dealers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 4. VISIT CHECK-IN / CHECK-OUT ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_checkin_checkout (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    visit_id INT UNSIGNED NOT NULL,
    
    checkin_time DATETIME NULL,
    checkin_lat DECIMAL(10, 8) NULL,
    checkin_lng DECIMAL(11, 8) NULL,
    checkin_address TEXT NULL,
    device_info TEXT NULL,
    
    checkout_time DATETIME NULL,
    checkout_lat DECIMAL(10, 8) NULL,
    checkout_lng DECIMAL(11, 8) NULL,
    checkout_address TEXT NULL,
    
    duration_minutes INT NULL,
    
    PRIMARY KEY (id),
    UNIQUE KEY uq_visit_checkin (visit_id),
    FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 5. VISIT NOTES ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_notes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    visit_id INT UNSIGNED NOT NULL,
    
    discussion_summary TEXT,
    requirements TEXT,
    competitor_info TEXT,
    next_action TEXT,
    follow_up_date DATE NULL,
    remarks TEXT,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT UNSIGNED,
    
    PRIMARY KEY (id),
    FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES company_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 6. VISIT PHOTOS ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_photos (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    visit_id INT UNSIGNED NOT NULL,
    photo_type VARCHAR(50), -- 'Store Photo', 'Dealer Photo', 'Product Display Photo', etc.
    photo_url VARCHAR(500) NOT NULL,
    description TEXT,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    PRIMARY KEY (id),
    FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ── 7. VISIT OUTCOMES ────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS visit_outcomes (
    id INT UNSIGNED NOT NULL AUTO_INCREMENT,
    visit_id INT UNSIGNED NOT NULL,
    
    outcome VARCHAR(100) NOT NULL, -- 'Order Collected', 'Quotation Required', 'Follow-Up Required', 'No Response', 'Completed'
    order_id INT UNSIGNED NULL, -- If an order was collected during the visit
    notes TEXT,
    
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    
    PRIMARY KEY (id),
    UNIQUE KEY uq_visit_outcome (visit_id),
    FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
