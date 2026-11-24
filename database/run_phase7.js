const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function run() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138',
        user: 'zyro_us777',
        password: 'AdDsFn5_^6r4cubh',
        database: 'admin_zyro',
        port: 3306,
        multipleStatements: true
    });

    try {
        const sqlPath = path.join(__dirname, '31_phase7_website_sps.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');
        console.log("Executing SQL...");
        await conn.query(sql);
        console.log("Success!");
    } catch (err) {
        console.error(err);
    } finally {
        await conn.end();
    }
}

run();
