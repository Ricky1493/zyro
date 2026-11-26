-- ============================================================================
-- Migration 56: CRM Performance Composite Indexes & Stored Procedure Optimization
-- ============================================================================

DROP PROCEDURE IF EXISTS sp_CreateIndexIfMissing;
DELIMITER //
CREATE PROCEDURE sp_CreateIndexIfMissing(
    IN p_table VARCHAR(64),
    IN p_index VARCHAR(64),
    IN p_cols  VARCHAR(255)
)
BEGIN
    DECLARE v_cnt INT DEFAULT 0;
    SELECT COUNT(*) INTO v_cnt
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = p_table
      AND INDEX_NAME = p_index;

    IF v_cnt = 0 THEN
        SET @ddl = CONCAT('CREATE INDEX ', p_index, ' ON ', p_table, ' (', p_cols, ')');
        PREPARE stmt FROM @ddl;
        EXECUTE stmt;
        DEALLOCATE PREPARE stmt;
    END IF;
END //
DELIMITER ;

-- 1. crm_leads composite covering indexes
CALL sp_CreateIndexIfMissing('crm_leads', 'idx_leads_comp_status_upd', 'company_id, status, updated_at');
CALL sp_CreateIndexIfMissing('crm_leads', 'idx_leads_comp_emp_status', 'company_id, assigned_employee_id, status');
CALL sp_CreateIndexIfMissing('crm_leads', 'idx_leads_comp_created', 'company_id, created_at');
CALL sp_CreateIndexIfMissing('crm_leads', 'idx_leads_comp_source', 'company_id, source');

-- 2. crm_lead_followups composite indexes
CALL sp_CreateIndexIfMissing('crm_lead_followups', 'idx_fu_comp_outcome_next', 'company_id, outcome_status, next_followup_date');
CALL sp_CreateIndexIfMissing('crm_lead_followups', 'idx_fu_comp_lead_date', 'company_id, lead_id, followup_date');

-- 3. crm_lead_timeline composite index
CALL sp_CreateIndexIfMissing('crm_lead_timeline', 'idx_tl_comp_lead_created', 'company_id, lead_id, created_at');

-- 4. crm_deals composite indexes
CALL sp_CreateIndexIfMissing('crm_deals', 'idx_deals_comp_pipe_stage', 'company_id, pipeline_id, stage_id, status');
CALL sp_CreateIndexIfMissing('crm_deals', 'idx_deals_comp_owner_status', 'company_id, deal_owner_id, status, updated_at');

-- 5. crm_quotations composite indexes
CALL sp_CreateIndexIfMissing('crm_quotations', 'idx_quotes_comp_status_created', 'company_id, status, created_at');
CALL sp_CreateIndexIfMissing('crm_quotations', 'idx_quotes_comp_lead_rev', 'company_id, lead_id, revision_number');

DROP PROCEDURE IF EXISTS sp_CreateIndexIfMissing;
