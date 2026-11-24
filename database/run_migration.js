const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  console.log('Connected to MySQL database.');

  const alters = [
    // 1. crm_lead_followups
    `ALTER TABLE crm_lead_followups ADD COLUMN outcome_status VARCHAR(30) NOT NULL DEFAULT 'Pending'`,
    `ALTER TABLE crm_lead_followups ADD COLUMN outcome_remarks TEXT NULL`,
    `ALTER TABLE crm_lead_followups ADD COLUMN completed_at DATETIME NULL`,
    `ALTER TABLE crm_lead_followups ADD COLUMN priority VARCHAR(20) NOT NULL DEFAULT 'Medium'`,
    // 2. crm_leads
    `ALTER TABLE crm_leads ADD COLUMN lead_score INT NOT NULL DEFAULT 50`,
    `ALTER TABLE crm_leads ADD COLUMN lead_grade VARCHAR(10) NOT NULL DEFAULT 'Warm'`,
    // 3. bill_sales_invoices
    `ALTER TABLE bill_sales_invoices ADD COLUMN lead_id INT UNSIGNED NULL`,
    `ALTER TABLE bill_sales_invoices ADD COLUMN proforma_parent_id INT UNSIGNED NULL`
  ];

  for (const sql of alters) {
    try {
      await connection.query(sql);
      console.log('Applied:', sql);
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME') {
        console.log('Column already exists, skipped:', sql);
      } else {
        console.warn('Notice on:', sql, err.message);
      }
    }
  }

  // 4. crm_sales_targets table
  const createTargetsTable = `
    CREATE TABLE IF NOT EXISTS crm_sales_targets (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT,
      company_id INT UNSIGNED NOT NULL,
      employee_id INT UNSIGNED NOT NULL,
      period_type VARCHAR(20) NOT NULL DEFAULT 'Monthly',
      period_key VARCHAR(20) NOT NULL,
      target_revenue DECIMAL(14,2) NOT NULL DEFAULT 0.00,
      target_leads INT NOT NULL DEFAULT 0,
      target_deals INT NOT NULL DEFAULT 0,
      notes TEXT NULL,
      created_by INT UNSIGNED NULL,
      created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      PRIMARY KEY (id),
      UNIQUE KEY uq_target_emp_period (company_id, employee_id, period_key)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
  `;
  await connection.query(createTargetsTable);
  console.log('crm_sales_targets table verified/created.');

  await connection.end();
  console.log('Migration complete successfully!');
}

run().catch(err => {
  console.error('Migration error:', err);
  process.exit(1);
});
