const mysql = require('mysql2/promise');
const fs = require('fs');

async function runScripts() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro', port: 3306, multipleStatements: true
    });

    try {
        console.log('Running tables script...');
        const tablesSql = fs.readFileSync('32_phase7_cms_tables.sql', 'utf8');
        await conn.query(tablesSql);

        console.log('Running SPs script...');
        const spsSql = fs.readFileSync('33_phase7_cms_sps.sql', 'utf8');
        await conn.query(spsSql);

        console.log('Phase 7.2 Database Setup Complete.');
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await conn.end();
    }
}
runScripts();
