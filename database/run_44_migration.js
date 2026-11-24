const fs = require('fs');
const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
    multipleStatements: true
  });

  try {
    console.log('Connected to remote MySQL database.');
    
    // 1. Create visit_routes
    console.log('Creating table visit_routes...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS visit_routes (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          company_id INT UNSIGNED NOT NULL,
          route_code VARCHAR(50) NOT NULL,
          route_name VARCHAR(150) NOT NULL,
          description TEXT NULL,
          start_location VARCHAR(200) NULL,
          end_location VARCHAR(200) NULL,
          state_id INT UNSIGNED NULL,
          city_id INT UNSIGNED NULL,
          distance_km DECIMAL(8,2) NULL,
          estimated_duration_hours DECIMAL(4,2) NULL,
          assigned_employee_id INT UNSIGNED NULL,
          status ENUM('Active', 'Inactive') DEFAULT 'Active',
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          created_by INT UNSIGNED NULL,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          updated_by INT UNSIGNED NULL,
          is_deleted TINYINT(1) DEFAULT 0,
          INDEX idx_vr_company (company_id),
          INDEX idx_vr_assigned_emp (assigned_employee_id),
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (assigned_employee_id) REFERENCES company_users(id) ON DELETE SET NULL,
          UNIQUE KEY uq_route_code_company (company_id, route_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('visit_routes table created / verified.');

    // 2. Create visit_customers
    console.log('Creating table visit_customers...');
    await connection.query(`
      CREATE TABLE IF NOT EXISTS visit_customers (
          id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
          company_id INT UNSIGNED NOT NULL,
          customer_code VARCHAR(50) NOT NULL,
          customer_name VARCHAR(255) NOT NULL,
          shop_or_company_name VARCHAR(255) NULL,
          customer_type VARCHAR(50) DEFAULT 'Retailer',
          mobile VARCHAR(20) NOT NULL,
          alternate_mobile VARCHAR(20) NULL,
          email VARCHAR(255) NULL,
          address TEXT NOT NULL,
          landmark VARCHAR(255) NULL,
          state_id INT UNSIGNED NULL,
          city_id INT UNSIGNED NULL,
          pincode VARCHAR(20) NULL,
          latitude DECIMAL(10,8) NULL,
          longitude DECIMAL(11,8) NULL,
          route_id INT UNSIGNED NULL,
          assigned_employee_id INT UNSIGNED NULL,
          created_by INT UNSIGNED NOT NULL,
          status VARCHAR(50) DEFAULT 'Active',
          gst_number VARCHAR(50) NULL,
          credit_limit DECIMAL(18,2) DEFAULT 0.00,
          notes TEXT NULL,
          created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
          updated_by INT UNSIGNED NULL,
          is_deleted TINYINT(1) DEFAULT 0,
          INDEX idx_vcust_company (company_id),
          INDEX idx_vcust_route (route_id),
          INDEX idx_vcust_assigned (assigned_employee_id),
          INDEX idx_vcust_created_by (created_by),
          FOREIGN KEY (company_id) REFERENCES companies(id) ON DELETE CASCADE,
          FOREIGN KEY (route_id) REFERENCES visit_routes(id) ON DELETE SET NULL,
          FOREIGN KEY (assigned_employee_id) REFERENCES company_users(id) ON DELETE SET NULL,
          FOREIGN KEY (created_by) REFERENCES company_users(id) ON DELETE CASCADE,
          UNIQUE KEY uq_vcust_code_company (company_id, customer_code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);
    console.log('visit_customers table created / verified.');

    // 3. Alter visits & beat_plans
    console.log('Checking columns on visits & beat_plans...');
    const [visitCols] = await connection.query(`SHOW COLUMNS FROM visits LIKE 'visit_customer_id'`);
    if (visitCols.length === 0) {
      console.log('Adding visit_customer_id and route_id to visits...');
      await connection.query(`ALTER TABLE visits ADD COLUMN visit_customer_id INT UNSIGNED NULL AFTER customer_id, ADD COLUMN route_id INT UNSIGNED NULL AFTER visit_type`);
    }

    const [bpCols] = await connection.query(`SHOW COLUMNS FROM beat_plans LIKE 'route_id'`);
    if (bpCols.length === 0) {
      console.log('Adding route_id to beat_plans...');
      await connection.query(`ALTER TABLE beat_plans ADD COLUMN route_id INT UNSIGNED NULL AFTER area`);
    }

    const [bpiCols] = await connection.query(`SHOW COLUMNS FROM beat_plan_items LIKE 'visit_customer_id'`);
    if (bpiCols.length === 0) {
      console.log('Adding visit_customer_id to beat_plan_items...');
      await connection.query(`ALTER TABLE beat_plan_items ADD COLUMN visit_customer_id INT UNSIGNED NULL AFTER customer_id`);
    }

    // 4. Stored Procedures
    console.log('Deploying Stored Procedures...');
    
    const path = require('path');
    const sqlContent = fs.readFileSync(path.join(__dirname, '44_field_sales_routes_customers.sql'), 'utf8');
    
    // Extract SP definitions between DELIMITER $$ and DELIMITER ;
    const spBlocks = sqlContent.split('DELIMITER $$')[1]?.split('DELIMITER ;')[0];
    if (spBlocks) {
      const spStatements = spBlocks.split('$$');
      for (const raw of spStatements) {
        const stmt = raw.trim();
        if (!stmt) continue;

        // Extract procedure name if CREATE PROCEDURE
        const match = stmt.match(/CREATE PROCEDURE\s+([a-zA-Z0-9_]+)/i);
        if (match) {
          const spName = match[1];
          console.log(`Deploying SP: ${spName}...`);
          await connection.query(`DROP PROCEDURE IF EXISTS ${spName}`);
          await connection.query(stmt);
          console.log(`✅ SP ${spName} deployed.`);
        } else if (stmt.toUpperCase().startsWith('DROP PROCEDURE')) {
          await connection.query(stmt);
        }
      }
    }

    console.log('\n🎉 Migration 44 completed successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
  } finally {
    await connection.end();
  }
}

run();
