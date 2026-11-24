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
    await connection.query("DROP PROCEDURE IF EXISTS sp_Crm_Lead_Save;");

    const sql = `
CREATE PROCEDURE sp_Crm_Lead_Save(
    IN p_id                     INT UNSIGNED,
    IN p_company_id             INT UNSIGNED,
    IN p_lead_code              VARCHAR(50),
    IN p_lead_name              VARCHAR(150),
    IN p_designation            VARCHAR(150),
    IN p_company_name           VARCHAR(150),
    IN p_contact_person         VARCHAR(150),
    IN p_mobile                 VARCHAR(20),
    IN p_alternate_mobile       VARCHAR(20),
    IN p_email                  VARCHAR(200),
    IN p_industry               VARCHAR(150),
    IN p_website                VARCHAR(255),
    IN p_address                TEXT,
    IN p_city                   VARCHAR(100),
    IN p_state                  VARCHAR(100),
    IN p_requirement            TEXT,
    IN p_source                 VARCHAR(50),
    IN p_status                 VARCHAR(50),
    IN p_assigned_employee_id   INT UNSIGNED,
    IN p_remarks                TEXT,
    IN p_user_id                INT UNSIGNED,
    OUT p_new_id                INT UNSIGNED,
    OUT p_error                 VARCHAR(255)
)
BEGIN
    DECLARE v_exists INT DEFAULT 0;
    
    SET p_error = NULL;
    
    IF p_id = 0 THEN
        SELECT COUNT(*) INTO v_exists FROM crm_leads 
        WHERE company_id = p_company_id AND lead_code = p_lead_code;
        
        IF v_exists > 0 THEN
            SET p_error = 'Lead Code already exists.';
        ELSE
            INSERT INTO crm_leads (
                company_id, lead_code, lead_name, designation, company_name, contact_person,
                mobile, alternate_mobile, email, industry, website, address, city, state, requirement, source, status,
                assigned_employee_id, remarks, created_by, updated_by
            ) VALUES (
                p_company_id, p_lead_code, p_lead_name, p_designation, p_company_name, p_contact_person,
                p_mobile, p_alternate_mobile, p_email, p_industry, p_website, p_address, p_city, p_state, p_requirement, p_source, p_status,
                p_assigned_employee_id, p_remarks, p_user_id, p_user_id
            );
            
            SET p_new_id = LAST_INSERT_ID();
            
            INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
            VALUES (p_company_id, p_new_id, 'Created', 'Lead created.', p_user_id);
            
            IF p_assigned_employee_id > 0 THEN
                INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, new_value, description, created_by)
                VALUES (p_company_id, p_new_id, 'Assigned', CAST(p_assigned_employee_id AS CHAR), 'Lead assigned upon creation.', p_user_id);
            END IF;
        END IF;
    ELSE
        SELECT COUNT(*) INTO v_exists FROM crm_leads 
        WHERE company_id = p_company_id AND id = p_id;
        
        IF v_exists = 0 THEN
            SET p_error = 'Lead not found.';
        ELSE
            UPDATE crm_leads SET
                lead_name = p_lead_name,
                designation = p_designation,
                company_name = p_company_name,
                contact_person = p_contact_person,
                mobile = p_mobile,
                alternate_mobile = p_alternate_mobile,
                email = p_email,
                industry = p_industry,
                website = p_website,
                address = p_address,
                city = p_city,
                state = p_state,
                requirement = p_requirement,
                source = p_source,
                remarks = p_remarks,
                updated_by = p_user_id
            WHERE id = p_id AND company_id = p_company_id;
            
            SET p_new_id = p_id;
            
            INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
            VALUES (p_company_id, p_new_id, 'Updated', 'Lead details updated.', p_user_id);
        END IF;
    END IF;
END;
    `;
    await connection.query(sql);
    console.log('SP Restored Successfully');
  } catch (err) {
    console.error(err);
  } finally {
    connection.end();
  }
}
run();
