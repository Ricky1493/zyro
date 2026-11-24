# Zyro CRM — Enterprise Architecture Upgrade: Master Implementation Plan
> **Document:** Comprehensive Technical & Functional Blueprint for CRM Modernization  
> **Modules Covered:** Deals/Opportunities, Multi-Pipeline Kanban, Custom Fields Engine, Intelligent SLA Routing, Omnichannel Inbox, Marketplace Ingestion, Quotation/CPQ, and Automated Workflows  
> **Target Release:** Zyro CRM v2.5 / v3.0  
> **Location:** `d:\Projects\Zyro\Case Study\CRM_Deals_Pipeline_Implementation_Plan.md`  
> **Date:** November 2026  

---

## 1. Executive Summary & Strategic Improvement Matrix

The current Zyro CRM module is built around a single flat `crm_leads` entity with a hardcoded 8-step status flow. While effective for simple single-touch retail transactions, modern multi-industry businesses (such as industrial manufacturing, B2B wholesale distribution, real estate, software agencies, and high-value service providers) require an enterprise-grade relationship and opportunity management engine.

This implementation plan modernizes Zyro CRM across **8 strategic dimensions**, transforming it from a basic lead-tracking tool into an intelligent, omnichannel revenue acceleration platform.

### Strategic Fit-Gap & Improvement Summary

| # | Current Gap in Zyro | Strategic Improvement | Core Business Impact |
|---|---|---|---|
| **1** | **Flat entity model** (`Lead` = everything). Lost context upon repeat business. | **Deals / Opportunities Architecture** | Splits data into **Account $\to$ Contacts $\to$ Multiple Deals**. Tracks customer lifetime value, concurrent projects, line items, and weighted pipeline revenue. |
| **2** | **Single, hardcoded 8-step status flow** (New $\to$ Lost). Inflexible across divisions. | **Multi-Pipeline & Kanban Configurator** | Supports parallel business funnels (e.g., fast 48-hr consumables vs. 90-day heavy engineering tenders) with drag-and-drop Kanban and customizable win probabilities. |
| **3** | **Rigid database schema** (`crm_leads`). Vertical fields require code/schema changes. | **Custom Fields & Dynamic Form Engine** | Metadata-driven attributes with JSONB backing. Allows real estate, manufacturing, or healthcare tenants to customize forms at runtime without code deployment. |
| **4** | **Manual dropdown allocation**. High lead response latency and unmonitored drop-off. | **Intelligent Routing & SLA Engine** | Automated lead distribution (Round-Robin, Geography/Pincode, Deal Value/Skill) paired with SLA countdown timers and auto-escalation alerts. |
| **5** | **External link hops** (`wa.me` links), zero call logging, and disconnected email. | **Two-Way Omnichannel Inbox** | Unifies WhatsApp Cloud API, browser-based WebRTC cloud telephony with audio recording, and two-way email sync onto a single customer timeline. |
| **6** | **Manual Excel & storefront entry**. Hours or days of delay from paid ad campaigns. | **Marketplace & Ad Webhook Ingestion** | Instant sub-3-second lead capture from **IndiaMART Push API, TradeIndia, Meta Lead Ads, and Google Ads** with automated deduplication. |
| **7** | **Rudimentary proforma invoices**. No margin controls, proposal revisions, or sign-offs. | **Quotation & CPQ Engine** | Configure, Price, Quote (CPQ) with multi-tier pricing, discount governance, versioning (`Q-101-v1`, `v2`), branded PDF quotes, and digital customer acceptance links. |
| **8** | **Passive aging reports** and manual task tracking. High lead decay rate. | **Automated Drip & SLA Workflow Engine** | Event-Condition-Action automation engine. Auto-sends WhatsApp/Email nurture templates, triggers re-engagement reminders, and prevents stalled deals. |

---

## 2. Detailed Breakdown of the 8 Core Improvements

### 2.1 True Deals & Opportunities Pipeline
* **The Problem:** In the legacy schema, a converted lead terminates the sales cycle. When an existing client returns months later, sales reps must either overwrite past notes or create a duplicate lead, corrupting conversion analytics.
* **The Solution:** Decouple into **Account** (company profile), **Contacts** (individual decision-makers: Purchase Manager, Technical Director), and **Deals** (revenue opportunities with Deal Value, Probability %, and Target Closing Date).
* **Formula for Weighted Forecasting:**
  $$\text{Weighted Deal Value} = \text{Deal Value} \times \left(\frac{\text{Win Probability \%}}{100}\right)$$
  $$\text{Total Open Pipeline Forecast} = \sum_{i=1}^{n} \left(\text{Deal Value}_i \times \frac{\text{Win Probability}_i}{100}\right)$$
* **Practical Example:** Client *Apex Industrial Tools* buys ₹2,00,000 of consumables in January. In May, they request a ₹25,00,000 CNC machine retrofit. Under the Deals architecture, Apex remains a single Account; a new Deal is opened for ₹25,00,000 at 60% probability (Weighted value: ₹15,00,000) closing on September 30. Historical records remain 100% intact.

---

### 2.2 Multi-Pipeline & Visual Kanban Board
* **The Problem:** A single hardcoded status progression cannot accommodate businesses operating multiple business models simultaneously.
* **The Solution:** Tenant-configurable pipelines with distinct stage names, color tags, sort orders, and default probability weights.
* **Practical Scenarios:**
  * **Pipeline A (Fast Consumables / B2B Retail):** *Inquiry $\to$ Stock Check $\to$ Payment Link Sent $\to$ Dispatched* (Turnaround: 48 hours).
  * **Pipeline B (Industrial Projects / Tenders):** *RFQ Ingest $\to$ CAD Review $\to$ Tender Submission $\to$ Commercial Negotiation $\to$ Contract Sign-Off* (Turnaround: 90 days).
* **Kanban Capabilities:** Real-time drag-and-drop transitions, stage deal counters, live aggregate stage value (₹), and instant win/loss modal capture.

---

### 2.3 Custom Fields & Dynamic Form Engine
* **The Problem:** Adding vertical-specific attributes (e.g., *BHK Type* for Real Estate, *Raw Material Grade & IncoTerms* for Manufacturing) currently requires modifying the SQL table and altering React components.
* **The Solution:** A metadata-driven table `crm_custom_field_definitions` combined with a `custom_fields JSON` column in entity tables (`crm_leads`, `crm_deals`, `customers`).
* **Field Types Supported:** Text, Number, Dropdown, Multi-Select, Date, Currency, Boolean, and File URL.
* **Validation Engine:** Enforces `is_required`, min/max values, unique constraints, and regex patterns dynamically on both React frontend and .NET backend.

---

### 2.4 Intelligent Lead Routing & SLA Auto-Assignment
* **The Problem:** New inquiries languish in an unassigned inbox until a manager manually triages them. Slow response times cause high lead drop-off.
* **The Solution:** An automated assignment engine supporting:
  * **Round-Robin:** Balanced cyclical distribution among active sales team members.
  * **Geography / Pincode Routing:** Directs leads to regional territory managers based on client state/city/pincode.
  * **Value & Skill Matching:** High-value inquiries (e.g., $> ₹10,00,000$) or specific product categories route strictly to senior domain engineers.
  * **SLA Countdown & Escalation:** First-touch SLA timer (e.g., 30 minutes). If no call/WhatsApp/status change occurs within 30 minutes, an escalation notice is sent to the regional head via WhatsApp/SMS, and the lead reassigns to an alternate representative.

---

### 2.5 Two-Way Omnichannel Inbox (WhatsApp, Email & Telephony)
* **The Problem:** Reps communicate using personal WhatsApp and private mobile calls. When a rep resigns, all prospect history and negotiations leave with them.
* **The Solution:** A centralized communication timeline directly embedded within each Lead and Deal record:
  * **WhatsApp Business Cloud API:** Inbound messages and media appear in real time via webhook. Outbound messages use approved Meta message templates and session replies.
  * **Cloud Telephony (Twilio / Exotel / Tata Tele):** Click-to-call directly inside the browser using WebRTC. Call duration, status, and MP3 audio recording links are automatically logged to the deal timeline.
  * **Two-Way Email Sync:** Integrated via SendGrid/Mailgun webhook for incoming emails and tenant SMTP/API for outbound replies.

---

### 2.6 Omnichannel Lead Capture & Marketplace Webhooks
* **The Problem:** Inquiries from paid campaigns and aggregator portals are manually exported to CSV and imported days later.
* **The Solution:** Dedicated high-throughput webhook listeners that ingest leads in under 3 seconds:
  * **IndiaMART Push API:** Instant ingestion of RFQ payloads.
  * **TradeIndia Lead API:** Real-time sync of B2B buyer inquiries.
  * **Meta Lead Ads:** Real-time Webhook subscription for Facebook & Instagram lead forms.
  * **Google Ads Lead Forms:** Instant HTTP POST webhook ingestion.
* **Intelligent Deduplication:** Matches incoming phone numbers (normalized to E.164) and email addresses against open leads and accounts to prevent duplicates and append inquiries to active deals.

---

### 2.7 Quotation & CPQ (Configure, Price, Quote) Engine
* **The Problem:** The current system provides only basic billing invoices. Sales teams cannot prepare formal proposals, manage revisions, or enforce discount authorization limits.
* **The Solution:** An integrated CPQ engine:
  * Pulls live product catalogs, SKUs, and tiered wholesale pricing.
  * **Discount Governance:** Reps can offer up to 10% discount; 10%–25% requires Sales Manager approval; $> 25\%$ requires Director sign-off.
  * **Proposal Versioning:** Full historical audit of revisions (`Q-2026-081-v1`, `v2`, `v3`).
  * **Branded PDF Generation:** Generates professional client proposals with terms, bank details, and product spec sheets.
  * **Digital Client Acceptance:** Generates a secure, mobile-friendly acceptance portal where clients can tap "Accept Proposal" with signature capture. Upon acceptance, the system automatically creates a confirmed Commerce Sales Order.

---

### 2.8 Automated Lead Nurturing & SLA Workflows
* **The Problem:** Reps forget to follow up with cold or contemplating leads. Inactive leads decay with zero system intervention.
* **The Solution:** An Event-Condition-Action (ECA) workflow automation engine:
  * **Trigger:** Lead created, Deal stage moved to "Quotation Sent", or No activity for $X$ days.
  * **Condition:** Deal value $> ₹50,000$, Industry = "Manufacturing", or Status = "Open".
  * **Action:** Send WhatsApp follow-up sequence, create priority reminder task for rep, notify manager on breach, or update lead temperature rating.

---

## 3. Master Database Architecture & SQL Migration Script

File: `database/migrations/46_crm_enterprise_upgrade.sql`

```sql
-- ============================================================================
-- Zyro CRM Migration 46: Enterprise CRM Engine Upgrade
-- Covers: Deals, Multi-Pipelines, Custom Fields, Routing, SLA, Omnichannel, CPQ, Workflows
-- ============================================================================

-- 1. MULTI-PIPELINE & STAGES
CREATE TABLE IF NOT EXISTS crm_pipelines (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    pipeline_name       VARCHAR(100) NOT NULL,
    description         TEXT NULL,
    is_default          TINYINT(1) DEFAULT 0,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_pipe_comp (company_id),
    CONSTRAINT fk_pipe_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_pipeline_stages (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    pipeline_id         INT UNSIGNED NOT NULL,
    stage_name          VARCHAR(100) NOT NULL,
    win_probability     INT NOT NULL DEFAULT 10,
    display_order       INT NOT NULL DEFAULT 1,
    stage_color         VARCHAR(20) DEFAULT '#2563EB',
    is_won              TINYINT(1) DEFAULT 0,
    is_lost             TINYINT(1) DEFAULT 0,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_stage_pipe (pipeline_id),
    CONSTRAINT fk_stage_pipe FOREIGN KEY (pipeline_id) REFERENCES crm_pipelines(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. ACCOUNT CONTACTS (Multiple Stakeholders per Organization)
CREATE TABLE IF NOT EXISTS crm_account_contacts (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    customer_id         INT UNSIGNED NOT NULL,
    full_name           VARCHAR(150) NOT NULL,
    email               VARCHAR(150) NULL,
    mobile              VARCHAR(20) NOT NULL,
    designation         VARCHAR(100) NULL,
    department          VARCHAR(100) NULL,
    is_primary          TINYINT(1) DEFAULT 0,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_ac_comp_cust (company_id, customer_id),
    CONSTRAINT fk_ac_cust FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. DEALS / OPPORTUNITIES
CREATE TABLE IF NOT EXISTS crm_deals (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    deal_code           VARCHAR(50) NOT NULL,
    deal_name           VARCHAR(200) NOT NULL,
    customer_id         INT UNSIGNED NOT NULL,
    contact_id          INT UNSIGNED NULL,
    pipeline_id         INT UNSIGNED NOT NULL,
    stage_id            INT UNSIGNED NOT NULL,
    deal_value          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    win_probability     INT NOT NULL DEFAULT 10,
    weighted_value      DECIMAL(12,2) GENERATED ALWAYS AS (deal_value * (win_probability / 100.0)) STORED,
    expected_close_date DATE NOT NULL,
    deal_owner_id       INT UNSIGNED NOT NULL,
    lead_source_id      VARCHAR(50) DEFAULT 'Manual',
    status              ENUM('Open', 'Won', 'Lost', 'Abandoned') NOT NULL DEFAULT 'Open',
    loss_reason         VARCHAR(255) NULL,
    won_order_id        INT UNSIGNED NULL,
    custom_fields       JSON NULL,
    remarks             TEXT NULL,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_deal_code (company_id, deal_code),
    KEY idx_deal_comp_status (company_id, status),
    KEY idx_deal_stage (stage_id),
    KEY idx_deal_owner (deal_owner_id),
    CONSTRAINT fk_deal_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_deal_cust FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    CONSTRAINT fk_deal_stage FOREIGN KEY (stage_id) REFERENCES crm_pipeline_stages(id),
    CONSTRAINT fk_deal_owner FOREIGN KEY (deal_owner_id) REFERENCES company_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_deal_items (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    deal_id             INT UNSIGNED NOT NULL,
    product_id          INT UNSIGNED NULL,
    item_name           VARCHAR(200) NOT NULL,
    sku                 VARCHAR(100) NULL,
    quantity            INT NOT NULL DEFAULT 1,
    unit_price          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_percent    DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    tax_percent         DECIMAL(5,2) NOT NULL DEFAULT 18.00,
    total_amount        DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_di_deal FOREIGN KEY (deal_id) REFERENCES crm_deals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_deal_stage_history (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    deal_id             INT UNSIGNED NOT NULL,
    from_stage_id       INT UNSIGNED NULL,
    to_stage_id         INT UNSIGNED NOT NULL,
    changed_by          INT UNSIGNED NOT NULL,
    remarks             VARCHAR(255) NULL,
    duration_days       INT DEFAULT 0,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_dsh_deal (deal_id),
    CONSTRAINT fk_dsh_deal FOREIGN KEY (deal_id) REFERENCES crm_deals(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. CUSTOM FIELDS & DYNAMIC FORM ENGINE
CREATE TABLE IF NOT EXISTS crm_custom_field_definitions (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    entity_type         ENUM('Lead', 'Deal', 'Account', 'Contact') NOT NULL,
    field_key           VARCHAR(50) NOT NULL,
    field_label         VARCHAR(100) NOT NULL,
    field_type          ENUM('Text', 'Number', 'Dropdown', 'MultiSelect', 'Date', 'Currency', 'Boolean') NOT NULL,
    options_json        JSON NULL,
    is_required         TINYINT(1) DEFAULT 0,
    default_value       VARCHAR(255) NULL,
    display_order       INT DEFAULT 1,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_field_key (company_id, entity_type, field_key),
    CONSTRAINT fk_cfd_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. INTELLIGENT LEAD ROUTING & SLA ENGINE
CREATE TABLE IF NOT EXISTS crm_lead_routing_rules (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    rule_name           VARCHAR(100) NOT NULL,
    routing_type        ENUM('RoundRobin', 'Geography', 'DealValue', 'ProductCategory') NOT NULL,
    criteria_json       JSON NULL,
    assigned_user_ids   JSON NOT NULL,
    last_assigned_index INT DEFAULT 0,
    priority            INT DEFAULT 1,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_lrr_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_sla_policies (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    policy_name         VARCHAR(100) NOT NULL,
    target_entity       ENUM('Lead', 'Deal') NOT NULL,
    max_response_minutes INT NOT NULL DEFAULT 30,
    escalation_user_id  INT UNSIGNED NOT NULL,
    action_type         ENUM('NotifyManager', 'ReassignLead', 'SendAlertWhatsApp') NOT NULL,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sla_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. TWO-WAY OMNICHANNEL INBOX (WhatsApp, Email, Telephony)
CREATE TABLE IF NOT EXISTS crm_communications (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    lead_id             INT UNSIGNED NULL,
    deal_id             INT UNSIGNED NULL,
    customer_id         INT UNSIGNED NULL,
    channel             ENUM('WhatsApp', 'Email', 'PhoneCall', 'SMS') NOT NULL,
    direction           ENUM('Inbound', 'Outbound') NOT NULL,
    sender              VARCHAR(150) NOT NULL,
    recipient           VARCHAR(150) NOT NULL,
    subject             VARCHAR(255) NULL,
    message_body        TEXT NOT NULL,
    recording_url       VARCHAR(500) NULL,
    call_duration_secs  INT DEFAULT 0,
    status              ENUM('Delivered', 'Read', 'Failed', 'Completed', 'Missed') DEFAULT 'Delivered',
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    KEY idx_comm_lead (lead_id),
    KEY idx_comm_deal (deal_id),
    CONSTRAINT fk_comm_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. MARKETPLACE & AD INGESTION INTEGRATIONS
CREATE TABLE IF NOT EXISTS crm_webhook_integrations (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    source_name         ENUM('IndiaMART', 'TradeIndia', 'MetaAds', 'GoogleAds', 'WebsiteCustom') NOT NULL,
    webhook_token       VARCHAR(100) NOT NULL UNIQUE,
    api_key             VARCHAR(255) NULL,
    default_lead_owner_id INT UNSIGNED NULL,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wh_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. QUOTATION & CPQ (Configure, Price, Quote) ENGINE
CREATE TABLE IF NOT EXISTS crm_quotations (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    deal_id             INT UNSIGNED NOT NULL,
    customer_id         INT UNSIGNED NOT NULL,
    quote_number        VARCHAR(50) NOT NULL,
    revision_number     INT NOT NULL DEFAULT 1,
    subtotal            DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    discount_amount     DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    tax_amount          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    grand_total         DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    status              ENUM('Draft', 'PendingApproval', 'Approved', 'Sent', 'Accepted', 'Rejected') DEFAULT 'Draft',
    terms_conditions    TEXT NULL,
    public_token        VARCHAR(64) NOT NULL UNIQUE,
    valid_until         DATE NOT NULL,
    created_by          INT UNSIGNED NOT NULL,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at          DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uq_quote_rev (company_id, quote_number, revision_number),
    CONSTRAINT fk_quote_deal FOREIGN KEY (deal_id) REFERENCES crm_deals(id) ON DELETE CASCADE,
    CONSTRAINT fk_quote_cust FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crm_quotation_items (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    quotation_id        INT UNSIGNED NOT NULL,
    product_id          INT UNSIGNED NULL,
    item_name           VARCHAR(200) NOT NULL,
    sku                 VARCHAR(100) NULL,
    quantity            INT NOT NULL DEFAULT 1,
    unit_price          DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    discount_percent    DECIMAL(5,2) DEFAULT 0.00,
    tax_percent         DECIMAL(5,2) DEFAULT 18.00,
    line_total          DECIMAL(12,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT fk_qi_quote FOREIGN KEY (quotation_id) REFERENCES crm_quotations(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. AUTOMATED WORKFLOW ENGINE
CREATE TABLE IF NOT EXISTS crm_workflow_rules (
    id                  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    company_id          INT UNSIGNED NOT NULL,
    workflow_name       VARCHAR(100) NOT NULL,
    trigger_event       VARCHAR(50) NOT NULL,
    conditions_json     JSON NOT NULL,
    actions_json        JSON NOT NULL,
    is_active           TINYINT(1) DEFAULT 1,
    created_at          DATETIME DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_wf_comp FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## 4. Stored Procedures & Transaction Logic

### 4.1 Lead Conversion into Account + Contact + Deal
```sql
DELIMITER //
DROP PROCEDURE IF EXISTS sp_CrmLead_ConvertToAccountDeal //
CREATE PROCEDURE sp_CrmLead_ConvertToAccountDeal(
    IN p_company_id         INT UNSIGNED,
    IN p_lead_id            INT UNSIGNED,
    IN p_deal_name          VARCHAR(200),
    IN p_deal_value         DECIMAL(12,2),
    IN p_expected_close     DATE,
    IN p_deal_owner_id      INT UNSIGNED,
    IN p_pipeline_id        INT UNSIGNED,
    IN p_user_id            INT UNSIGNED,
    OUT p_customer_id       INT UNSIGNED,
    OUT p_deal_id           INT UNSIGNED,
    OUT p_error             VARCHAR(255)
)
BEGIN
    DECLARE v_lead_name VARCHAR(150);
    DECLARE v_comp_name VARCHAR(150);
    DECLARE v_mobile VARCHAR(20);
    DECLARE v_email VARCHAR(200);
    DECLARE v_city VARCHAR(100);
    DECLARE v_state VARCHAR(100);
    DECLARE v_first_stage INT UNSIGNED;
    DECLARE v_init_prob INT DEFAULT 10;
    DECLARE v_deal_code VARCHAR(50);

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        SET p_error = 'Failed to convert lead to account and deal.';
    END;

    SET p_error = NULL;

    SELECT lead_name, COALESCE(company_name, lead_name), mobile, email, city, state
    INTO v_lead_name, v_comp_name, v_mobile, v_email, v_city, v_state
    FROM crm_leads WHERE id = p_lead_id AND company_id = p_company_id;

    IF v_lead_name IS NULL THEN
        SET p_error = 'Lead not found.';
    ELSE
        START TRANSACTION;

        -- 1. Create or Find Customer Account
        SELECT id INTO p_customer_id FROM customers 
        WHERE company_id = p_company_id AND (mobile = v_mobile OR email = v_email) LIMIT 1;

        IF p_customer_id IS NULL THEN
            INSERT INTO customers (company_id, customer_code, customer_name, contact_person, mobile, email, city, state, is_active)
            VALUES (p_company_id, CONCAT('ACC-', LPAD(p_lead_id, 5, '0')), v_comp_name, v_lead_name, v_mobile, v_email, v_city, v_state, 1);
            SET p_customer_id = LAST_INSERT_ID();
        END IF;

        -- 2. Create Primary Contact
        INSERT INTO crm_account_contacts (company_id, customer_id, full_name, mobile, email, designation, is_primary)
        VALUES (p_company_id, p_customer_id, v_lead_name, v_mobile, v_email, 'Primary Contact', 1);

        -- 3. Resolve First Stage
        SELECT id, win_probability INTO v_first_stage, v_init_prob
        FROM crm_pipeline_stages
        WHERE pipeline_id = p_pipeline_id
        ORDER BY display_order ASC LIMIT 1;

        -- 4. Create Deal Record
        SET v_deal_code = CONCAT('DL-', DATE_FORMAT(NOW(), '%y%m'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
        INSERT INTO crm_deals (company_id, deal_code, deal_name, customer_id, contact_id, pipeline_id, stage_id, deal_value, win_probability, expected_close_date, deal_owner_id, status)
        VALUES (p_company_id, v_deal_code, p_deal_name, p_customer_id, LAST_INSERT_ID(), p_pipeline_id, v_first_stage, p_deal_value, v_init_prob, p_expected_close, p_deal_owner_id, 'Open');
        SET p_deal_id = LAST_INSERT_ID();

        -- 5. Complete Lead Record
        UPDATE crm_leads SET status = 'Converted', updated_at = NOW() WHERE id = p_lead_id;

        COMMIT;
    END IF;
END //
DELIMITER ;
```

---

## 5. Backend Architecture & Service Layer (.NET 8 LTS)

### 5.1 Domain Event-Driven Architecture (MediatR)
To maintain zero direct coupling between CRM, Quotations, and Commerce Fulfillment, all cross-boundary actions execute via domain events:

* `LeadIngestedFromWebhookEvent`: Triggered by IndiaMART/Meta endpoints; fires auto-routing, SLA policy registration, and WhatsApp welcome message.
* `DealStageChangedEvent`: Triggered when deal moves on the Kanban board; logs audit history and evaluates workflow triggers.
* `DealWonEvent`: Triggered upon 100% stage completion; calls Commerce Order factory to reserve inventory.
* `QuotationAcceptedEvent`: Client approves proposal online; generates sales order and tax invoice.
* `SlaBreachedEvent`: Fired by background timer when response window elapses; triggers escalation dispatch.

### 5.2 Background Worker Services
* `SlaMonitoringWorker.cs` (`IHostedService`): Runs every 60 seconds; checks pending leads against active SLA thresholds and triggers auto-escalations or reassignments.
* `WorkflowExecutionWorker.cs`: Evaluates active drip sequences, checks stage aging, and triggers scheduled WhatsApp/Email follow-up templates.

### 5.3 REST API Endpoints

```
══════════════════════════════════════════════════════════════════════════════════
                            MASTER API ROUTE DIRECTORY
══════════════════════════════════════════════════════════════════════════════════

1. DEALS & PIPELINES
   GET    /api/v1/crm/deals/kanban/{pipelineId}          <-- Kanban columns with live sums
   GET    /api/v1/crm/deals/forecast                     <-- Weighted pipeline analytics
   POST   /api/v1/crm/deals                              <-- Create opportunity
   PATCH  /api/v1/crm/deals/{id}/move-stage              <-- Drag-and-drop state machine
   POST   /api/v1/crm/deals/{id}/convert-to-order        <-- 1-Click Commerce handoff

2. CUSTOM FIELDS ENGINE
   GET    /api/v1/crm/custom-fields/{entityType}         <-- Fetch schema definition
   POST   /api/v1/crm/custom-fields                      <-- Create custom field (Admin)

3. OMNICHANNEL INBOX
   POST   /api/v1/crm/omnichannel/whatsapp/webhook       <-- Meta WhatsApp Cloud webhook
   POST   /api/v1/crm/omnichannel/whatsapp/send          <-- Send template / message
   POST   /api/v1/crm/omnichannel/telephony/call         <-- Initiate browser WebRTC call
   POST   /api/v1/crm/omnichannel/telephony/recording    <-- Twilio/Exotel recording callback

4. MARKETPLACE INGESTION
   POST   /api/v1/crm/webhooks/indiamart/{token}         <-- IndiaMART Push API receiver
   POST   /api/v1/crm/webhooks/meta-ads/{token}          <-- Meta Lead Ads webhook
   POST   /api/v1/crm/webhooks/tradeindia/{token}        <-- TradeIndia API receiver

5. QUOTATIONS & CPQ
   POST   /api/v1/crm/quotes                             <-- Build new quote (v1)
   POST   /api/v1/crm/quotes/{id}/revise                 <-- Create new revision (v2)
   GET    /api/v1/crm/quotes/{id}/pdf                    <-- Generate branded PDF proposal
   POST   /api/v1/crm/quotes/public/{token}/accept       <-- Client digital sign-off

6. WORKFLOWS & SLA
   GET    /api/v1/crm/workflows                          <-- List active triggers
   POST   /api/v1/crm/workflows                          <-- Save trigger-condition-action rule
```

---

## 6. Frontend Architecture (React 18 + Material-UI)

### Component Hierarchy

```
frontend/src/pages/crm/
├── deals/
│   ├── DealKanbanPage.jsx            <-- Drag-and-drop board with stage aggregates
│   ├── DealDetailPage.jsx            <-- Overview, financial cards, line items, audit log
│   └── DealModal.jsx                 <-- Create / Edit opportunity modal
├── accounts/
│   ├── AccountListPage.jsx           <-- Searchable company accounts directory
│   └── AccountDetailPage.jsx         <-- Account 360° (Contacts, Multiple Deals, Orders, Ledger)
├── inbox/
│   ├── OmnichannelInboxPage.jsx      <-- Unified WhatsApp, Email & Call log console
│   ├── WhatsAppChatFeed.jsx          <-- Two-way WhatsApp message bubble feed
│   └── SoftphoneDialerModal.jsx      <-- WebRTC in-browser phone dialer with recording
├── quotes/
│   ├── QuotationBuilderPage.jsx      <-- CPQ item selector, volume discounts, margin check
│   ├── QuotationRevisionsList.jsx    <-- Version history (v1, v2)
│   └── PublicQuoteAcceptance.jsx     <-- Mobile-friendly client acceptance portal
├── automation/
│   ├── RoutingRulesPage.jsx          <-- Round-Robin & Geo rule configuration
│   └── WorkflowRuleBuilderPage.jsx   <-- Visual Trigger-Condition-Action builder
└── components/
    └── DynamicFormRenderer.jsx       <-- Dynamic input form generator for Custom Fields
```

---

## 7. Phased 8-Week Implementation Roadmap

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                              8-WEEK IMPLEMENTATION TIMELINE                            │
└────────────────────────────────────────────────────────────────────────────────────────┘

  WEEKS 1-2: CORE ARCHITECTURE          WEEKS 3-4: INTELLIGENCE & INGESTION
  ┌──────────────────────────────────┐  ┌──────────────────────────────────────────────┐
  │ • Migration 46 (DB Schema & SPs) │  │ • IndiaMART, TradeIndia, Meta Webhook Engine │
  │ • Deals & Multi-Pipeline Engine  │  │ • Deduplication & Auto-Assignment Service    │
  │ • React Drag-and-Drop Kanban UI  │  │ • Custom Fields Engine & Dynamic Form UI     │
  └──────────────────────────────────┘  └──────────────────────────────────────────────┘
                    │                                          │
                    ▼                                          ▼
  WEEKS 5-6: OMNICHANNEL & CPQ          WEEKS 7-8: AUTOMATION & COMMERCE HANDOFF
  ┌──────────────────────────────────┐  ┌──────────────────────────────────────────────┐
  │ • WhatsApp Cloud API Integration │  │ • Background SLA Timer & Auto-Escalation     │
  │ • WebRTC Cloud Telephony In-App  │  │ • Automated Drip & Inactivity Workflows      │
  │ • Quotation & CPQ Engine (v1/v2) │  │ • 1-Click Deal Won ──► Commerce Sales Order  │
  │ • Branded PDF Proposal Generator │  │ • End-to-End System Testing & Release        │
  └──────────────────────────────────┘  └──────────────────────────────────────────────┘
```

### Sprint Delivery Matrix

| Sprint | Weeks | Primary Modules | Deliverables | Verification Milestone |
|:---:|:---:|---|---|---|
| **Sprint 1** | Week 1–2 | **Deals & Multi-Pipeline** | Tables, DTOs, `DealKanbanPage.jsx`, weighted pipeline formula. | Reps drag deals between custom stages; weighted pipeline totals update in real time. |
| **Sprint 2** | Week 3–4 | **Marketplace Ingestion & Custom Fields** | Webhook receivers, deduplication, Round-Robin router, `DynamicFormRenderer.jsx`. | IndiaMART lead arrives in $< 3\text{s}$, auto-routes to on-duty rep, dynamic fields render. |
| **Sprint 3** | Week 5–6 | **Omnichannel Inbox & CPQ Engine** | WhatsApp webhook, WebRTC dialer, quotation builder, PDF generator, digital sign-off page. | In-app browser phone call logs MP3 recording; client signs quote online via mobile link. |
| **Sprint 4** | Week 7–8 | **Workflows, SLA & Order Bridge** | SLA worker, event-condition-action engine, `DealWon` $\to$ Commerce Sales Order conversion. | Deal marked Won automatically creates confirmed Sales Order and Tax Invoice with zero manual re-entry. |

---

## 8. Summary of Commercial & Operational Impact

1. **300% Faster Lead Engagement:** Instant webhook ingestion and auto-assignment reduce inquiry response time from hours to under 3 minutes.
2. **Predictable Cash Flow:** Weighted pipeline forecasting eliminates subjective sales guessing, giving executives mathematically sound revenue projections.
3. **Institutional Memory Retention:** Moving all WhatsApp chats, email threads, and phone recordings into the CRM ensures customer history remains permanently with the enterprise.
4. **Maximized Deal Sizes & Margin Protection:** CPQ versioning and discount approval thresholds protect profitability while accelerating quotation turnaround.
5. **Seamless Enterprise Scale:** Dynamic custom fields and multi-pipeline capabilities allow Zyro to onboard diverse industry verticals (manufacturing, services, retail) with zero code modifications.
