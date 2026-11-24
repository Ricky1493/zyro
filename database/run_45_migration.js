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

    // 1. sp_BeatPlan_Save
    console.log('Updating sp_BeatPlan_Save...');
    await connection.query(`DROP PROCEDURE IF EXISTS sp_BeatPlan_Save`);
    await connection.query(`
      CREATE PROCEDURE sp_BeatPlan_Save(
          IN p_id INT UNSIGNED,
          IN p_company_id INT UNSIGNED,
          IN p_beat_name VARCHAR(150),
          IN p_sales_executive_id INT UNSIGNED,
          IN p_area VARCHAR(150),
          IN p_route VARCHAR(150),
          IN p_route_id INT UNSIGNED,
          IN p_day_of_week VARCHAR(20),
          IN p_status VARCHAR(50),
          IN p_user_id INT UNSIGNED,
          OUT p_new_id INT UNSIGNED
      )
      BEGIN
          IF p_id = 0 OR p_id IS NULL THEN
              INSERT INTO beat_plans (
                  company_id, beat_name, sales_executive_id, area, route, route_id, day_of_week, status, created_by, updated_by
              ) VALUES (
                  p_company_id, p_beat_name, p_sales_executive_id, p_area, p_route, NULLIF(p_route_id, 0), p_day_of_week, COALESCE(p_status, 'Active'), p_user_id, p_user_id
              );
              SET p_new_id = LAST_INSERT_ID();
          ELSE
              UPDATE beat_plans SET
                  beat_name = p_beat_name,
                  sales_executive_id = p_sales_executive_id,
                  area = p_area,
                  route = p_route,
                  route_id = NULLIF(p_route_id, 0),
                  day_of_week = p_day_of_week,
                  status = COALESCE(p_status, status),
                  updated_by = p_user_id,
                  updated_at = CURRENT_TIMESTAMP
              WHERE id = p_id AND company_id = p_company_id;
              SET p_new_id = p_id;
          END IF;
      END
    `);

    // 2. sp_BeatPlanItem_Save
    console.log('Updating sp_BeatPlanItem_Save...');
    await connection.query(`DROP PROCEDURE IF EXISTS sp_BeatPlanItem_Save`);
    await connection.query(`
      CREATE PROCEDURE sp_BeatPlanItem_Save(
          IN p_beat_plan_id INT UNSIGNED,
          IN p_sequence_number INT,
          IN p_dealer_id INT UNSIGNED,
          IN p_customer_id INT UNSIGNED,
          IN p_visit_customer_id INT UNSIGNED,
          IN p_visit_frequency VARCHAR(50)
      )
      BEGIN
          INSERT INTO beat_plan_items (
              beat_plan_id, sequence_number, dealer_id, customer_id, visit_customer_id, visit_frequency
          ) VALUES (
              p_beat_plan_id, p_sequence_number, NULLIF(p_dealer_id, 0), NULLIF(p_customer_id, 0), NULLIF(p_visit_customer_id, 0), p_visit_frequency
          );
      END
    `);

    // 3. sp_Visit_Save
    console.log('Updating sp_Visit_Save...');
    await connection.query(`DROP PROCEDURE IF EXISTS sp_Visit_Save`);
    await connection.query(`
      CREATE PROCEDURE sp_Visit_Save(
          IN p_id INT UNSIGNED,
          IN p_company_id INT UNSIGNED,
          IN p_employee_id INT UNSIGNED,
          IN p_visit_date DATE,
          IN p_visit_time TIME,
          IN p_visit_type VARCHAR(50),
          IN p_lead_id INT UNSIGNED,
          IN p_customer_id INT UNSIGNED,
          IN p_visit_customer_id INT UNSIGNED,
          IN p_dealer_id INT UNSIGNED,
          IN p_route_id INT UNSIGNED,
          IN p_purpose VARCHAR(100),
          IN p_priority VARCHAR(50),
          IN p_status VARCHAR(50),
          IN p_remarks TEXT,
          IN p_user_id INT UNSIGNED,
          OUT p_new_id INT UNSIGNED,
          OUT p_visit_number VARCHAR(50)
      )
      BEGIN
          DECLARE v_new_number VARCHAR(50);
          
          IF p_id = 0 OR p_id IS NULL THEN
              SET v_new_number = CONCAT('VST-', DATE_FORMAT(NOW(), '%Y%m%d'), '-', LPAD(FLOOR(RAND() * 9999), 4, '0'));
              
              INSERT INTO visits (
                  company_id, visit_number, employee_id, visit_date, visit_time, 
                  visit_type, lead_id, customer_id, visit_customer_id, dealer_id, route_id,
                  purpose, priority, status, remarks, created_by, updated_by
              ) VALUES (
                  p_company_id, v_new_number, p_employee_id, p_visit_date, p_visit_time,
                  p_visit_type, NULLIF(p_lead_id, 0), NULLIF(p_customer_id, 0), NULLIF(p_visit_customer_id, 0), NULLIF(p_dealer_id, 0), NULLIF(p_route_id, 0),
                  p_purpose, COALESCE(p_priority, 'Medium'), COALESCE(p_status, 'Planned'), p_remarks, p_user_id, p_user_id
              );
              SET p_new_id = LAST_INSERT_ID();
              SET p_visit_number = v_new_number;
          ELSE
              UPDATE visits SET
                  employee_id = p_employee_id,
                  visit_date = p_visit_date,
                  visit_time = p_visit_time,
                  visit_type = p_visit_type,
                  lead_id = NULLIF(p_lead_id, 0),
                  customer_id = NULLIF(p_customer_id, 0),
                  visit_customer_id = NULLIF(p_visit_customer_id, 0),
                  dealer_id = NULLIF(p_dealer_id, 0),
                  route_id = NULLIF(p_route_id, 0),
                  purpose = p_purpose,
                  priority = COALESCE(p_priority, priority),
                  status = COALESCE(p_status, status),
                  remarks = p_remarks,
                  updated_by = p_user_id,
                  updated_at = CURRENT_TIMESTAMP
              WHERE id = p_id AND company_id = p_company_id;
              
              SET p_new_id = p_id;
              SELECT visit_number INTO p_visit_number FROM visits WHERE id = p_id;
          END IF;
      END
    `);

    // 4. sp_Visit_GetAll
    console.log('Updating sp_Visit_GetAll...');
    await connection.query(`DROP PROCEDURE IF EXISTS sp_Visit_GetAll`);
    await connection.query(`
      CREATE PROCEDURE sp_Visit_GetAll(
          IN p_company_id INT UNSIGNED,
          IN p_allowed_user_ids TEXT,
          IN p_employee_id INT UNSIGNED,
          IN p_route_id INT UNSIGNED,
          IN p_dealer_id INT UNSIGNED,
          IN p_visit_customer_id INT UNSIGNED,
          IN p_status VARCHAR(50),
          IN p_from_date DATE,
          IN p_to_date DATE,
          IN p_page INT,
          IN p_page_size INT
      )
      BEGIN
          DECLARE v_offset INT;
          SET v_offset = (p_page - 1) * p_page_size;
          
          SELECT COUNT(*) AS total_count
          FROM visits v
          WHERE v.company_id = p_company_id AND v.is_deleted = 0
            AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
            AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
            AND (p_route_id = 0 OR v.route_id = p_route_id)
            AND (p_dealer_id = 0 OR v.dealer_id = p_dealer_id)
            AND (p_visit_customer_id = 0 OR v.visit_customer_id = p_visit_customer_id)
            AND (p_status IS NULL OR p_status = '' OR v.status = p_status)
            AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
            AND (p_to_date IS NULL OR v.visit_date <= p_to_date);

          SELECT v.*,
                 CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
                 d.dealer_name,
                 c.customer_name,
                 vc.customer_name AS visit_customer_name,
                 vc.shop_or_company_name,
                 vr.route_name,
                 vr.route_code,
                 l.lead_name AS lead_first_name, '' AS lead_last_name
          FROM visits v
          LEFT JOIN company_users e ON v.employee_id = e.id
          LEFT JOIN dealers d ON v.dealer_id = d.id
          LEFT JOIN customers c ON v.customer_id = c.id
          LEFT JOIN visit_customers vc ON v.visit_customer_id = vc.id
          LEFT JOIN visit_routes vr ON v.route_id = vr.id
          LEFT JOIN crm_leads l ON v.lead_id = l.id
          WHERE v.company_id = p_company_id AND v.is_deleted = 0
            AND (p_allowed_user_ids IS NULL OR p_allowed_user_ids = '' OR FIND_IN_SET(v.employee_id, p_allowed_user_ids) > 0)
            AND (p_employee_id = 0 OR v.employee_id = p_employee_id)
            AND (p_route_id = 0 OR v.route_id = p_route_id)
            AND (p_dealer_id = 0 OR v.dealer_id = p_dealer_id)
            AND (p_visit_customer_id = 0 OR v.visit_customer_id = p_visit_customer_id)
            AND (p_status IS NULL OR p_status = '' OR v.status = p_status)
            AND (p_from_date IS NULL OR v.visit_date >= p_from_date)
            AND (p_to_date IS NULL OR v.visit_date <= p_to_date)
          ORDER BY v.visit_date DESC, v.visit_time DESC
          LIMIT p_page_size OFFSET v_offset;
      END
    `);

    // 5. sp_Visit_GetById
    console.log('Updating sp_Visit_GetById...');
    await connection.query(`DROP PROCEDURE IF EXISTS sp_Visit_GetById`);
    await connection.query(`
      CREATE PROCEDURE sp_Visit_GetById(
          IN p_company_id INT UNSIGNED,
          IN p_id INT UNSIGNED
      )
      BEGIN
          SELECT v.*,
                 CONCAT(e.first_name, ' ', e.last_name) AS employee_name,
                 d.dealer_name,
                 c.customer_name,
                 vc.customer_name AS visit_customer_name,
                 vc.shop_or_company_name,
                 vc.mobile AS visit_customer_mobile,
                 vc.address AS visit_customer_address,
                 vr.route_name,
                 vr.route_code,
                 l.lead_name AS lead_first_name, '' AS lead_last_name
          FROM visits v
          LEFT JOIN company_users e ON v.employee_id = e.id
          LEFT JOIN dealers d ON v.dealer_id = d.id
          LEFT JOIN customers c ON v.customer_id = c.id
          LEFT JOIN visit_customers vc ON v.visit_customer_id = vc.id
          LEFT JOIN visit_routes vr ON v.route_id = vr.id
          LEFT JOIN crm_leads l ON v.lead_id = l.id
          WHERE v.id = p_id AND v.company_id = p_company_id AND v.is_deleted = 0;

          SELECT * FROM visit_checkin_checkout WHERE visit_id = p_id;
          SELECT * FROM visit_notes WHERE visit_id = p_id;
          SELECT * FROM visit_photos WHERE visit_id = p_id;
          SELECT vo.*, o.order_number, o.net_amount
          FROM visit_outcomes vo
          LEFT JOIN orders o ON vo.order_id = o.id
          WHERE vo.visit_id = p_id;
      END
    `);

    console.log('All visit and beat plan stored procedures updated successfully!');
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  } finally {
    await connection.end();
  }
}

run();
