const mysql = require('mysql2/promise');

const sections = [
  { type: 'Hero', order: 0, title: 'Welcome to Zyro Store', subtitle: 'The ultimate spare parts solution', is_enabled: 1 },
  { type: 'BannerSlider', order: 10, title: 'Top Deals', subtitle: 'Save big on latest arrivals', is_enabled: 1 },
  { type: 'FeaturedCategories', order: 20, title: 'Shop by Category', subtitle: 'Browse our extensive catalog', is_enabled: 1 },
  { type: 'FeaturedProducts', order: 30, title: 'Trending Products', subtitle: 'Most popular items this week', is_enabled: 1 },
  { type: 'WhyChooseUs', order: 40, title: 'Why Zyro?', subtitle: 'Quality, Trust & Fast Delivery', is_enabled: 1 },
  { type: 'Testimonials', order: 50, title: 'What Our Clients Say', subtitle: 'Real reviews from real people', is_enabled: 1 },
  { type: 'FAQ', order: 60, title: 'Got Questions?', subtitle: 'We have answers', is_enabled: 1 },
  { type: 'Contact', order: 70, title: 'Get In Touch', subtitle: 'Support available 24/7', is_enabled: 1 }
];

async function seed() {
    const conn = await mysql.createConnection({
        host: '50.7.144.138', user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh', database: 'admin_zyro', port: 3306
    });

    try {
        console.log("Seeding homepage sections for company 1...");
        for (const s of sections) {
            await conn.query(`
                INSERT INTO cms_homepage_sections (company_id, section_type, sort_order, title, subtitle, is_enabled)
                VALUES (1, ?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                sort_order = VALUES(sort_order),
                title = VALUES(title),
                subtitle = VALUES(subtitle),
                is_enabled = VALUES(is_enabled)
            `, [s.type, s.order, s.title, s.subtitle, s.is_enabled]);
            console.log(`- Seeded ${s.type}`);
        }
        console.log("Seeding complete!");
    } catch (err) {
        console.error("Error seeding:", err);
    } finally {
        await conn.end();
    }
}

seed();
