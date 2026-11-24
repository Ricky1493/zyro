const mysql = require('mysql2/promise');

async function run() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138',
        user: 'zyro_us777',
        password: 'AdDsFn5_^6r4cubh',
        database: 'admin_zyro',
        port: 3306
    });

    try {
        const sps = ['sp_GetCommerceConfig', 'sp_SaveCommerceConfig', 'sp_GetCompanyBranding', 'sp_SaveCompanyBranding'];
        for (const sp of sps) {
            try {
                const [rows] = await conn.query(`SHOW CREATE PROCEDURE ${sp}`);
                console.log(`\n--- ${sp} ---`);
                console.log(rows[0]['Create Procedure']);
            } catch (e) {
                console.log(`Error dumping ${sp}: ${e.message}`);
            }
        }
    } finally {
        await conn.end();
    }
}

run();
