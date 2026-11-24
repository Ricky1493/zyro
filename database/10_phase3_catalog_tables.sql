-- ============================================================
-- Zyro CRM + Commerce SaaS
-- Phase 3 — Catalog Module Tables
-- ============================================================

-- ============================================================
-- 1. PRODUCT HIERARCHY LEVELS (Company-defined)
-- ============================================================
CREATE TABLE IF NOT EXISTS product_hierarchy_levels (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED    NOT NULL,
    level_name      VARCHAR(100)    NOT NULL,       -- e.g. "Category", "Make", "Brand"
    sort_order      INT             NOT NULL DEFAULT 0,
    is_required     TINYINT(1)      NOT NULL DEFAULT 1,
    is_enabled      TINYINT(1)      NOT NULL DEFAULT 1,
    created_by      INT UNSIGNED    NULL,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by      INT UNSIGNED    NULL,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_phl_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 2. PRODUCT HIERARCHY NODES (Values at each level)
-- ============================================================
CREATE TABLE IF NOT EXISTS product_hierarchy_nodes (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id      INT UNSIGNED    NOT NULL,
    level_id        INT UNSIGNED    NOT NULL,
    parent_id       INT UNSIGNED    NULL,           -- parent node (for hierarchical traversal)
    node_name       VARCHAR(255)    NOT NULL,
    slug            VARCHAR(255)    NULL,
    description     TEXT            NULL,
    image_url       VARCHAR(500)    NULL,
    is_active       TINYINT(1)      NOT NULL DEFAULT 1,
    sort_order      INT             NOT NULL DEFAULT 0,
    created_by      INT UNSIGNED    NULL,
    created_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by      INT UNSIGNED    NULL,
    updated_at      DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_node_slug (company_id, level_id, slug),
    CONSTRAINT fk_phn_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
    CONSTRAINT fk_phn_level  FOREIGN KEY (level_id)  REFERENCES product_hierarchy_levels(id) ON DELETE CASCADE,
    CONSTRAINT fk_phn_parent FOREIGN KEY (parent_id) REFERENCES product_hierarchy_nodes(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 3. PRODUCTS
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
    id                  INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    company_id          INT UNSIGNED    NOT NULL,
    sku                 VARCHAR(100)    NOT NULL,
    product_name        VARCHAR(255)    NOT NULL,
    description         TEXT            NULL,
    status              VARCHAR(20)     NOT NULL DEFAULT 'Active',  -- Active, Inactive, Draft
    -- SEO
    meta_title          VARCHAR(255)    NULL,
    meta_description    TEXT            NULL,
    slug                VARCHAR(255)    NULL,
    -- Audit
    created_by          INT UNSIGNED    NULL,
    created_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by          INT UNSIGNED    NULL,
    updated_at          DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_product_sku (company_id, sku),
    CONSTRAINT fk_prod_company FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 4. PRODUCT HIERARCHY MAPPING
-- ============================================================
CREATE TABLE IF NOT EXISTS product_hierarchy_mapping (
    id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    product_id  INT UNSIGNED    NOT NULL,
    node_id     INT UNSIGNED    NOT NULL,
    level_id    INT UNSIGNED    NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_phm (product_id, node_id),
    CONSTRAINT fk_phm_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT fk_phm_node    FOREIGN KEY (node_id)    REFERENCES product_hierarchy_nodes(id) ON DELETE CASCADE,
    CONSTRAINT fk_phm_level   FOREIGN KEY (level_id)   REFERENCES product_hierarchy_levels(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 5. PRODUCT IMAGES
-- ============================================================
CREATE TABLE IF NOT EXISTS product_images (
    id          INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    product_id  INT UNSIGNED    NOT NULL,
    image_url   VARCHAR(500)    NOT NULL,
    alt_text    VARCHAR(255)    NULL,
    is_primary  TINYINT(1)      NOT NULL DEFAULT 0,
    sort_order  INT             NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT fk_pi_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 6. PRODUCT DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS product_documents (
    id              INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    product_id      INT UNSIGNED    NOT NULL,
    document_name   VARCHAR(255)    NOT NULL,
    document_url    VARCHAR(500)    NOT NULL,
    document_type   VARCHAR(50)     NULL,           -- PDF, Video, Manual, etc.
    sort_order      INT             NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT fk_pd_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- 7. PRODUCT VARIANTS
-- ============================================================
CREATE TABLE IF NOT EXISTS product_variants (
    id                  INT UNSIGNED    NOT NULL AUTO_INCREMENT,
    product_id          INT UNSIGNED    NOT NULL,
    variant_sku         VARCHAR(100)    NULL,
    attribute_name      VARCHAR(100)    NOT NULL,   -- e.g. "Color", "Size", "Storage"
    attribute_value     VARCHAR(255)    NOT NULL,   -- e.g. "Red", "XL", "128GB"
    price               DECIMAL(18,2)   NULL,
    stock_quantity      INT             NULL DEFAULT 0,
    is_active           TINYINT(1)      NOT NULL DEFAULT 1,
    sort_order          INT             NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    CONSTRAINT fk_pv_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
