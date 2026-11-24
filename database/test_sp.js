const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    port: 3306,
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro',
  });

  try {
    const [rows] = await connection.query(`
      CALL sp_Commerce_Customer_Save(
        0, 1, 'TEST001', 'Test Name', 'Contact Person', '9999999999', '', '', '', '', NULL, 'Comp', 'Active', 'Rem', 'Manual', 1, @new_id, @err
      );
    `);
    
    const [out] = await connection.query("SELECT @new_id, @err;");
    console.log("Output:", out);
  } catch (e) {
    console.error('Error:', e);
  } finally {
    await connection.end();
  }
}

run();
