const mysql = require('mysql2/promise');

async function seed() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138',
        user: 'zyro_us777',
        password: 'AdDsFn5_^6r4cubh',
        database: 'admin_zyro'
    });

    try {
        const companyId = 1; // Assuming company ID 1 for demo

        // 1. Seed Banners
        console.log('Seeding Banners...');
        await conn.execute(`
            INSERT INTO cms_banners (company_id, banner_type, title, subtitle, image_url, button_text, button_url, sort_order, is_active, show_on_homepage)
            VALUES 
            (?, 'Homepage Banner', 'India\'s Leading Spare Parts Supplier', 'Quality parts for every vehicle', '/uploads/cms/banner1.webp', 'Shop Now', '/shop', 10, 1, 1),
            (?, 'Homepage Banner', 'Summer Offer - 20% Off', 'On all brake systems and suspension parts', '/uploads/cms/banner2.webp', 'View Offers', '/offers', 20, 1, 1)
        `, [companyId, companyId]);

        // 2. Get some product IDs
        const [products] = await conn.execute('SELECT id, product_name FROM products LIMIT 5');
        if (products.length > 0) {
            console.log('Seeding Featured Products...');
            for (let i = 0; i < products.length; i++) {
                await conn.execute('INSERT IGNORE INTO cms_featured_products (company_id, product_id, sort_order, status) VALUES (?, ?, ?, 1)', 
                    [companyId, products[i].id, (i + 1) * 10]);
            }
        }

        // 3. Get some category IDs
        const [categories] = await conn.execute('SELECT id, node_name FROM product_hierarchy_nodes WHERE parent_id IS NOT NULL LIMIT 5');
        if (categories.length > 0) {
            console.log('Seeding Featured Categories...');
            for (let i = 0; i < categories.length; i++) {
                await conn.execute('INSERT IGNORE INTO cms_featured_categories (company_id, category_id, sort_order, status) VALUES (?, ?, ?, 1)', 
                    [companyId, categories[i].id, (i + 1) * 10]);
            }
        }

        // 4. Ensure Homepage Sections are enabled
        console.log('Enabling Homepage Sections...');
        const sections = ['Hero', 'BannerSlider', 'FeaturedCategories', 'FeaturedProducts'];
        for (let s of sections) {
            await conn.execute(`
                INSERT INTO cms_homepage_sections (company_id, section_type, is_enabled, sort_order, title)
                VALUES (?, ?, 1, ?, ?)
                ON DUPLICATE KEY UPDATE is_enabled = 1
            `, [companyId, s, sections.indexOf(s) * 10, s]);
        }

        console.log('Demo Seeding Complete!');
    } catch (err) {
        console.error('Error seeding demo data:', err);
    } finally {
        await conn.end();
    }
}

seed();
