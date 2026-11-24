const mysql = require('mysql2/promise');

async function seed() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138',
        user: 'zyro_us777',
        password: 'AdDsFn5_^6r4cubh',
        database: 'admin_zyro'
    });

    try {
        const companyId = 1;

        console.log('Seeding Banners...');
        const banners = [
            [companyId, 'Homepage Banner', "India's Leading Spare Parts Supplier", 'Quality parts for every vehicle', '/uploads/cms/banner1.webp', 'Shop Now', '/shop', 10, 1, 1],
            [companyId, 'Homepage Banner', 'Summer Offer - 20% Off', 'On all brake systems and suspension parts', '/uploads/cms/banner2.webp', 'View Offers', '/offers', 20, 1, 1]
        ];

        for (let b of banners) {
            await conn.execute(`
                INSERT INTO cms_banners (company_id, banner_type, title, subtitle, image_url, button_text, button_url, sort_order, is_active, show_on_homepage)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `, b);
        }

        const [products] = await conn.execute('SELECT id, product_name FROM products LIMIT 5');
        if (products.length > 0) {
            console.log('Seeding Featured Products...');
            for (let i = 0; i < products.length; i++) {
                await conn.execute('INSERT IGNORE INTO cms_featured_products (company_id, product_id, sort_order, status) VALUES (?, ?, ?, 1)', 
                    [companyId, products[i].id, (i + 1) * 10]);
            }
        }

        const [categories] = await conn.execute('SELECT id, node_name FROM product_hierarchy_nodes WHERE parent_id IS NOT NULL LIMIT 5');
        if (categories.length > 0) {
            console.log('Seeding Featured Categories...');
            for (let i = 0; i < categories.length; i++) {
                await conn.execute('INSERT IGNORE INTO cms_featured_categories (company_id, category_id, sort_order, status) VALUES (?, ?, ?, 1)', 
                    [companyId, categories[i].id, (i + 1) * 10]);
            }
        }

        console.log('Enabling Homepage Sections...');
        const sections = ['BannerSlider', 'FeaturedCategories', 'FeaturedProducts', 'Testimonials', 'FAQ'];
        for (let s of sections) {
            await conn.execute(`
                INSERT INTO cms_homepage_sections (company_id, section_type, is_enabled, sort_order, title)
                VALUES (?, ?, 1, ?, ?)
                ON DUPLICATE KEY UPDATE is_enabled = 1
            `, [companyId, s, sections.indexOf(s) * 10, s]);
        }

        console.log('Seeding Testimonials and FAQs...');
        await conn.execute("INSERT IGNORE INTO cms_testimonials (company_id, customer_name, designation, company_name, testimonial_text, photo_url, is_active) VALUES (?, 'John Doe', 'CEO', 'TechCorp', 'Amazing service and high quality spare parts. Highly recommended!', '/uploads/cms/avatar1.png', 1)", [companyId]);
        await conn.execute("INSERT IGNORE INTO cms_testimonials (company_id, customer_name, designation, company_name, testimonial_text, photo_url, is_active) VALUES (?, 'Sarah Smith', 'Manager', 'AutoFix', 'The best B2B platform we have ever used.', '/uploads/cms/avatar2.png', 1)", [companyId]);
        await conn.execute("INSERT IGNORE INTO cms_testimonials (company_id, customer_name, designation, company_name, testimonial_text, photo_url, is_active) VALUES (?, 'Michael Brown', 'Owner', 'FastMechanics', 'Unbeatable prices and super fast delivery.', '/uploads/cms/avatar3.png', 1)", [companyId]);

        await conn.execute("INSERT IGNORE INTO cms_faqs (company_id, question, answer, sort_order, is_active) VALUES (?, 'What is the return policy?', 'You can return parts within 30 days of delivery.', 10, 1)", [companyId]);
        await conn.execute("INSERT IGNORE INTO cms_faqs (company_id, question, answer, sort_order, is_active) VALUES (?, 'Do you offer bulk discounts?', 'Yes, we offer special pricing for bulk orders.', 20, 1)", [companyId]);
        await conn.execute("INSERT IGNORE INTO cms_faqs (company_id, question, answer, sort_order, is_active) VALUES (?, 'How long does shipping take?', 'Standard shipping takes 3-5 business days.', 30, 1)", [companyId]);

        console.log('Demo Seeding Complete!');
    } catch (err) {
        console.error('Error seeding demo data:', err);
    } finally {
        await conn.end();
    }
}

seed();
