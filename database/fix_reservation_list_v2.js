const mysql = require('mysql2/promise');

async function run() {
  const c = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  await c.query(`
    DROP PROCEDURE IF EXISTS sp_stock_reservation_list;
    CREATE PROCEDURE sp_stock_reservation_list(
        IN p_company_id INT UNSIGNED,
        IN p_status VARCHAR(50),
        IN p_page INT,
        IN p_page_size INT
    )
    BEGIN
        DECLARE v_offset INT DEFAULT 0;
        SET p_page = GREATEST(COALESCE(p_page, 1), 1);
        SET p_page_size = GREATEST(COALESCE(p_page_size, 20), 1);
        SET v_offset = (p_page - 1) * p_page_size;

        SELECT COUNT(*) AS total_count
        FROM stock_reservations
        WHERE company_id = p_company_id
          AND (COALESCE(p_status, '') = '' OR status = p_status);

        SELECT
            sr.id, sr.order_id, sr.warehouse_id, sr.product_id, sr.variant_id,
            sr.reserved_qty, sr.released_qty, sr.status, sr.reference_number, sr.created_at,
            w.warehouse_name,
            p.product_name, p.sku,
            o.order_number,
            COALESCE(ws.available_qty, 0) AS total_stock,
            COALESCE(ws.reserved_qty, 0) AS total_reserved,
            GREATEST(COALESCE(ws.available_qty, 0) - COALESCE(ws.reserved_qty, 0), 0) AS available_stock
        FROM stock_reservations sr
        JOIN warehouses w ON w.id = sr.warehouse_id
        JOIN products p ON p.id = sr.product_id
        LEFT JOIN orders o ON o.id = sr.order_id
        LEFT JOIN warehouse_stock ws ON ws.company_id = sr.company_id
            AND ws.warehouse_id = sr.warehouse_id
            AND ws.product_id = sr.product_id
            AND (ws.variant_id = sr.variant_id OR (ws.variant_id IS NULL AND sr.variant_id IS NULL))
        WHERE sr.company_id = p_company_id
          AND (COALESCE(p_status, '') = '' OR sr.status = p_status)
        ORDER BY sr.created_at DESC, sr.id DESC
        LIMIT p_page_size OFFSET v_offset;
    END;
  `);
  console.log('Updated sp_stock_reservation_list!');
  await c.end();
}
run();
