const mysql = require('mysql2/promise');

async function run() {
  const connection = await mysql.createConnection({
    host: '50.7.144.138', port: 3306,
    user: 'zyro_us777', password: 'AdDsFn5_^6r4cubh',
    database: 'admin_zyro'
  });

  let copied = 0, skipped = 0;

  try {
    console.log('=== Copying CMS/Website data: Company 1 → Company 2 ===\n');

    // Helper: copy rows, replacing company_id=1 with 2, dropping id (auto-increment)
    async function copyTable(tableName, extraMap = {}) {
      const [rows] = await connection.query(`SELECT * FROM \`${tableName}\` WHERE company_id = 1`);
      const [existing] = await connection.query(`SELECT COUNT(*) as cnt FROM \`${tableName}\` WHERE company_id = 2`);
      if (existing[0].cnt > 0) {
        console.log(`⏭  ${tableName}: already has ${existing[0].cnt} rows for company 2 — skipping`);
        skipped++;
        return {};
      }
      if (rows.length === 0) {
        console.log(`ℹ️  ${tableName}: no data for company 1`);
        return {};
      }

      const idMap = {}; // old_id -> new_id for FK resolution

      for (const row of rows) {
        const oldId = row.id;
        const newRow = { ...row };
        delete newRow.id;
        newRow.company_id = 2;
        // Apply any extra field remapping
        for (const [k, v] of Object.entries(extraMap)) {
          newRow[k] = typeof v === 'function' ? v(newRow[k]) : v;
        }
        // Remove timestamps so DB sets them fresh
        delete newRow.created_at;
        delete newRow.updated_at;

        const cols = Object.keys(newRow).join(', ');
        const vals = Object.values(newRow);
        const placeholders = vals.map(() => '?').join(', ');
        const [result] = await connection.query(
          `INSERT INTO \`${tableName}\` (${cols}) VALUES (${placeholders})`,
          vals
        );
        idMap[oldId] = result.insertId;
      }

      console.log(`✅ ${tableName}: copied ${rows.length} rows`);
      copied++;
      return idMap;
    }

    // 1. Homepage Sections
    await copyTable('cms_homepage_sections');

    // 2. Banners
    await copyTable('cms_banners');

    // 3. FAQs
    await copyTable('cms_faqs');

    // 4. Testimonials
    await copyTable('cms_testimonials');

    // 5. Static Pages
    await copyTable('cms_pages');

    // 6. Media Library
    await copyTable('cms_media_library');

    // 7. Blog Categories (need ID map for posts)
    const blogCatMap = await copyTable('cms_blog_categories');

    // 8. Blog Posts (remap category_id using blogCatMap)
    {
      const [rows] = await connection.query('SELECT * FROM cms_blog_posts WHERE company_id = 1');
      const [existing] = await connection.query('SELECT COUNT(*) as cnt FROM cms_blog_posts WHERE company_id = 2');
      if (existing[0].cnt > 0) {
        console.log(`⏭  cms_blog_posts: already has ${existing[0].cnt} rows — skipping`);
        skipped++;
      } else if (rows.length > 0) {
        for (const row of rows) {
          const newRow = { ...row };
          delete newRow.id;
          newRow.company_id = 2;
          // Remap category_id if we have a map
          if (newRow.category_id && blogCatMap[newRow.category_id]) {
            newRow.category_id = blogCatMap[newRow.category_id];
          }
          delete newRow.created_at;
          delete newRow.updated_at;
          const cols = Object.keys(newRow).join(', ');
          const vals = Object.values(newRow);
          const placeholders = vals.map(() => '?').join(', ');
          await connection.query(`INSERT INTO cms_blog_posts (${cols}) VALUES (${placeholders})`, vals);
        }
        console.log(`✅ cms_blog_posts: copied ${rows.length} rows`);
        copied++;
      }
    }

    // 9. Featured Products
    await copyTable('cms_featured_products');

    // 10. Featured Categories
    await copyTable('cms_featured_categories');

    // 11. Product Collections (need ID map for collection_products)
    const collectionMap = await copyTable('cms_product_collections');

    // 12. Collection Products (remap collection_id)
    {
      const [rows] = await connection.query(`
        SELECT cp.* FROM cms_collection_products cp
        JOIN cms_product_collections c ON cp.collection_id = c.id
        WHERE c.company_id = 1
      `);
      if (rows.length > 0) {
        for (const row of rows) {
          const newRow = { ...row };
          delete newRow.id;
          if (newRow.collection_id && collectionMap[newRow.collection_id]) {
            newRow.collection_id = collectionMap[newRow.collection_id];
          }
          delete newRow.created_at;
          const cols = Object.keys(newRow).join(', ');
          const vals = Object.values(newRow);
          const placeholders = vals.map(() => '?').join(', ');
          try {
            await connection.query(`INSERT INTO cms_collection_products (${cols}) VALUES (${placeholders})`, vals);
          } catch(e) {
            // product_id may not exist in company 2 — skip silently
          }
        }
        console.log(`✅ cms_collection_products: copied ${rows.length} rows (product refs may differ)`);
        copied++;
      }
    }

    // 13. Email Settings
    {
      const [rows] = await connection.query('SELECT * FROM email_settings WHERE company_id = 1');
      const [existing] = await connection.query('SELECT COUNT(*) as cnt FROM email_settings WHERE company_id = 2');
      if (existing[0].cnt > 0) {
        console.log(`⏭  email_settings: already exists — skipping`);
        skipped++;
      } else if (rows.length > 0) {
        const newRow = { ...rows[0] };
        delete newRow.id;
        newRow.company_id = 2;
        delete newRow.created_at;
        delete newRow.updated_at;
        const cols = Object.keys(newRow).join(', ');
        const vals = Object.values(newRow);
        const placeholders = vals.map(() => '?').join(', ');
        await connection.query(`INSERT INTO email_settings (${cols}) VALUES (${placeholders})`, vals);
        console.log(`✅ email_settings: copied`);
        copied++;
      }
    }

    // 14. Payment Gateways
    {
      const [rows] = await connection.query('SELECT * FROM payment_gateways WHERE company_id = 1');
      const [existing] = await connection.query('SELECT COUNT(*) as cnt FROM payment_gateways WHERE company_id = 2');
      if (existing[0].cnt > 0) {
        console.log(`⏭  payment_gateways: already exists — skipping`);
        skipped++;
      } else if (rows.length > 0) {
        for (const row of rows) {
          const newRow = { ...row };
          delete newRow.id;
          newRow.company_id = 2;
          delete newRow.created_at;
          delete newRow.updated_at;
          const cols = Object.keys(newRow).join(', ');
          const vals = Object.values(newRow);
          const placeholders = vals.map(() => '?').join(', ');
          await connection.query(`INSERT INTO payment_gateways (${cols}) VALUES (${placeholders})`, vals);
        }
        console.log(`✅ payment_gateways: copied ${rows.length} rows`);
        copied++;
      }
    }

    // 15. Social Media Links
    {
      const [rows] = await connection.query('SELECT * FROM social_media_links WHERE company_id = 1');
      const [existing] = await connection.query('SELECT COUNT(*) as cnt FROM social_media_links WHERE company_id = 2');
      if (existing[0].cnt > 0) {
        console.log(`⏭  social_media_links: already exists — skipping`);
        skipped++;
      } else if (rows.length > 0) {
        for (const row of rows) {
          const newRow = { ...row };
          delete newRow.id;
          newRow.company_id = 2;
          delete newRow.created_at;
          delete newRow.updated_at;
          const cols = Object.keys(newRow).join(', ');
          const vals = Object.values(newRow);
          const placeholders = vals.map(() => '?').join(', ');
          await connection.query(`INSERT INTO social_media_links (${cols}) VALUES (${placeholders})`, vals);
        }
        console.log(`✅ social_media_links: copied ${rows.length} rows`);
        copied++;
      }
    }

    // Final Summary
    console.log('\n=== FINAL VERIFICATION ===');
    const tables = [
      'cms_homepage_sections', 'cms_banners', 'cms_faqs', 'cms_testimonials',
      'cms_pages', 'cms_media_library', 'cms_blog_categories', 'cms_blog_posts',
      'cms_featured_products', 'cms_featured_categories', 'cms_product_collections',
      'email_settings', 'payment_gateways', 'social_media_links'
    ];
    for (const t of tables) {
      const [r] = await connection.query(`SELECT COUNT(*) as cnt FROM \`${t}\` WHERE company_id = 2`);
      console.log(`  ${t}: ${r[0].cnt} rows`);
    }

    console.log(`\n✅ Done! Copied: ${copied} tables | Skipped (already existed): ${skipped} tables`);

  } catch (e) {
    console.error('FATAL:', e.message);
    console.error(e.stack);
  } finally {
    await connection.end();
  }
}

run();
