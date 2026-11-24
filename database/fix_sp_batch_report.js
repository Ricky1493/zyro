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
    DROP PROCEDURE IF EXISTS sp_batch_report;
    CREATE PROCEDURE sp_batch_report(
        IN p_company_id INT UNSIGNED,
        IN p_product_id INT UNSIGNED
    )
    BEGIN
        SELECT b.*, p.product_name, p.sku
        FROM batch_master b
        JOIN products p ON p.id = b.product_id
        WHERE b.company_id = p_company_id
          AND (COALESCE(p_product_id, 0) = 0 OR b.product_id = p_product_id)
        ORDER BY b.exp_date IS NULL, b.exp_date ASC, b.created_at DESC;
    END;
  `);
  console.log('Done!');
  await c.end();
}
run();
