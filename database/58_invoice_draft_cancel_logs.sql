-- ============================================================================
-- Migration 58: Invoice Activity Logs (Draft, Edit, Send, Payment, Cancel)
-- ============================================================================

CREATE TABLE IF NOT EXISTS bill_invoice_logs (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id INT UNSIGNED NOT NULL,
    invoice_id INT UNSIGNED NOT NULL,
    action_type VARCHAR(50) NOT NULL,
    description VARCHAR(500) NOT NULL,
    actor_type VARCHAR(30) NOT NULL DEFAULT 'Staff',
    actor_name VARCHAR(150) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_bil_comp_inv (company_id, invoice_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
