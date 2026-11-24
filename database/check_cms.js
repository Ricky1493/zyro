const mysql = require('mysql2/promise');
async function check() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro', port: 3306
    });
    const [tables] = await conn.query("SHOW TABLES LIKE 'cms_%'");
    for (let t of tables) {
        const tableName = Object.values(t)[0];
        const [cnt] = await conn.query(`SELECT COUNT(*) as c FROM ${tableName}`);
        console.log(`${tableName}: ${cnt[0].c}`);
    }
    const [sections] = await conn.query("SELECT * FROM cms_homepage_sections WHERE company_id = 1");
    console.log("Sections for company 1:", sections);
    await conn.end();
}
check();
