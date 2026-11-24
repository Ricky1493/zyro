const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138',
    user: 'zyro_us777',
    password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });

  try {
    console.log('Adding password_hash to customers...');
    await connection.query('ALTER TABLE customers ADD COLUMN password_hash VARCHAR(255) NULL AFTER email;');
    console.log('Success.');
  } catch (err) {
    console.error('Error on customers:', err.message);
  }

  try {
    console.log('Adding password_hash to dealers...');
    await connection.query('ALTER TABLE dealers ADD COLUMN password_hash VARCHAR(255) NULL AFTER email;');
    console.log('Success.');
  } catch (err) {
    console.error('Error on dealers:', err.message);
  }

  await connection.end();
}

run();
