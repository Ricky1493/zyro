using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using MySql.Data.MySqlClient;
using Dapper;
using CRMCommerce.MODEL.DTOs;
using CRMCommerce.MODEL.DTOs.Public;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Cms;
using CRMCommerce.DAL.Interfaces;

namespace CRMCommerce.DAL.Repositories
{
    public class PublicRepository : IPublicRepository
    {
        private readonly string _connStr;
        public PublicRepository(IConfiguration config) => _connStr = config.GetConnectionString("Default");

        public async Task<PublicCompanyInitDto?> GetCompanyInitAsync(string host, string? companyCode)
        {
            using var conn = new MySqlConnection(_connStr);
            var result = new PublicCompanyInitDto();

            // Find company
            var companySql = @"
                SELECT c.id, c.company_name, c.company_code,
                       m.crm_enabled as IsCrmEnabled,
                       m.commerce_enabled as IsCommerceEnabled,
                       m.static_website_enabled as IsStaticWebsiteEnabled
                FROM companies c
                LEFT JOIN company_modules m ON c.id = m.company_id
                WHERE (c.website_url LIKE CONCAT('%', @host, '%'))
                   OR (@companyCode IS NOT NULL AND c.company_code = @companyCode)
                LIMIT 1";
                
            var company = await conn.QueryFirstOrDefaultAsync<dynamic>(companySql, new { host, companyCode });
            if (company == null) return null;

            result.CompanyId = (int)company.id;
            result.CompanyName = company.company_name;
            result.CompanyCode = company.company_code;
            result.IsCrmEnabled = Convert.ToBoolean(company.IsCrmEnabled);
            result.IsCommerceEnabled = Convert.ToBoolean(company.IsCommerceEnabled);
            result.IsStaticWebsiteEnabled = Convert.ToBoolean(company.IsStaticWebsiteEnabled);

            // Load Branding
            var brandingSql = "SELECT * FROM company_branding WHERE company_id = @CompanyId LIMIT 1";
            result.Branding = await conn.QueryFirstOrDefaultAsync<PublicBrandingDto>(brandingSql, new { CompanyId = result.CompanyId }) ?? new PublicBrandingDto();

            // Load Menus
            var menusSql = "SELECT id as Id, menu_type as Type, parent_id as ParentId, label as Label, url as Url, new_tab as NewTab, sort_order as `Order` FROM cms_menus WHERE company_id = @CompanyId ORDER BY sort_order";
            result.Menus = (await conn.QueryAsync<CmsMenuDto>(menusSql, new { CompanyId = result.CompanyId })).AsList();

            // Load Footer Settings
            var footerSql = @"SELECT 
                                col1_title AS Col1Title,
                                col2_title AS Col2Title,
                                col3_title AS Col3Title,
                                col4_title AS Col4Title,
                                footer_description AS FooterDescription,
                                copyright_text AS CopyrightText,
                                address AS Address,
                                email AS Email,
                                phone AS Phone,
                                whatsapp AS Whatsapp,
                                google_map_url AS GoogleMapUrl,
                                social_facebook AS SocialFacebook,
                                social_twitter AS SocialTwitter,
                                social_instagram AS SocialInstagram,
                                social_linkedin AS SocialLinkedIn
                            FROM cms_footer_settings 
                            WHERE company_id = @CompanyId LIMIT 1";
            result.Footer = await conn.QueryFirstOrDefaultAsync<FooterSettingsDto>(footerSql, new { CompanyId = result.CompanyId }) ?? new FooterSettingsDto();

            // Load Active Pages for Header / Footer / CMS
            var pagesSql = @"SELECT 
                                id as Id, company_id as CompanyId, title as Title, slug as Slug,
                                meta_title as MetaTitle, meta_description as MetaDescription, is_active as IsActive,
                                show_in_header as ShowInHeader, header_order as HeaderOrder,
                                show_in_footer as ShowInFooter, footer_section as FooterSection, sort_order as SortOrder
                            FROM cms_pages 
                            WHERE company_id = @CompanyId AND is_active = 1 
                            ORDER BY sort_order ASC, created_at DESC";
            result.Pages = (await conn.QueryAsync<PageDto>(pagesSql, new { CompanyId = result.CompanyId })).AsList();

            return result;
        }

        public async Task<PublicCompanyConfigDto?> GetCompanyConfigAsync(string host, string? companyCode)
        {
            using var conn = new MySqlConnection(_connStr);
            var result = new PublicCompanyConfigDto();

            using (var multi = await conn.QueryMultipleAsync("sp_GetPublicCompanyConfig", 
                new { p_host = host, p_company_code = companyCode }, commandType: CommandType.StoredProcedure))
            {
                if (multi.IsConsumed) return null;

            // 1. Branding
            var branding = await multi.ReadFirstOrDefaultAsync<PublicBrandingDto>();
            if (branding == null) return null;
            result.Branding = branding;



            // 2. Config
            result.Config = await multi.ReadFirstOrDefaultAsync<CommerceConfigDto>() ?? new CommerceConfigDto();

            // 3. Social
            result.SocialLinks = (await multi.ReadAsync<SocialLinkDto>()).ToList();

            // 4. Homepage Sections
            result.HomepageSections = (await multi.ReadAsync<PublicHomepageSectionDto>()).ToList();

            // 5. Banners
            result.Banners = (await multi.ReadAsync<PublicBannerDto>()).ToList();

            // 6. Featured Products
            result.FeaturedProducts = (await multi.ReadAsync<PublicProductDto>()).ToList();

            // 7. Featured Categories
            result.FeaturedCategories = (await multi.ReadAsync<PublicFeaturedCategoryDto>()).ToList();

            // 8. Product Collections
            result.ProductCollections = (await multi.ReadAsync<PublicProductCollectionDto>()).ToList();

                var collectionProducts = (await multi.ReadAsync<CollectionProductMapper>()).ToList();
                foreach (var col in result.ProductCollections)
                {
                    col.Products = collectionProducts.Where(cp => cp.CollectionId == col.Id).Cast<PublicProductDto>().ToList();
                }
            }

            // Override config with Super Admin modules if present (Moved to end to ensure DataReader is closed)
            var modules = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT commerce_enabled, static_website_enabled, COALESCE(sa_enquiry_enabled, 1) as sa_enquiry_enabled, COALESCE(sa_customer_login_enabled, 1) as sa_customer_login_enabled, COALESCE(sa_dealer_login_enabled, 1) as sa_dealer_login_enabled FROM company_modules WHERE company_id = @id",
                new { id = result.Branding.Id });

            if (modules != null)
            {
                result.IsCommerceEnabled = Convert.ToBoolean(modules.commerce_enabled);
                result.IsStaticWebsiteEnabled = Convert.ToBoolean(modules.static_website_enabled);

                if (!Convert.ToBoolean(modules.sa_enquiry_enabled))
                {
                    if (result.Config.WebsiteOrderingMode == 1) result.Config.WebsiteOrderingMode = 0; // Disabled
                    else if (result.Config.WebsiteOrderingMode == 3) result.Config.WebsiteOrderingMode = 2; // Order only
                }
                if (!Convert.ToBoolean(modules.sa_customer_login_enabled))
                {
                    result.Config.CustCustomerLogin = false;
                }
                if (!Convert.ToBoolean(modules.sa_dealer_login_enabled))
                {
                    result.Config.DlrDealerLogin = false;
                }
            }

            // Fetch Payment Gateways (masking ApiSecret for security on public site)
            var gatewaysSql = "SELECT id as Id, company_id as CompanyId, gateway_name as GatewayName, merchant_id as MerchantId, api_key as ApiKey, NULL as ApiSecret, webhook_url as WebhookUrl, environment as Environment, priority as Priority, is_active as IsActive FROM payment_gateways WHERE company_id = @CompanyId AND is_active = 1";
            result.PaymentGateways = (await conn.QueryAsync<PaymentGatewayDto>(gatewaysSql, new { CompanyId = result.Branding.Id })).ToList();

            // Load Menus
            var menusSql = "SELECT id as Id, menu_type as Type, parent_id as ParentId, label as Label, url as Url, new_tab as NewTab, sort_order as `Order` FROM cms_menus WHERE company_id = @CompanyId ORDER BY sort_order";
            result.Menus = (await conn.QueryAsync<CRMCommerce.MODEL.DTOs.Cms.CmsMenuDto>(menusSql, new { CompanyId = result.Branding.Id })).ToList();

            // Load Trending Searches
            try
            {
                await EnsureSearchTablesAsync(conn);
                var trendingRaw = await conn.QueryFirstOrDefaultAsync<string>(
                    "SELECT trending_searches FROM cms_search_settings WHERE company_id = @CompanyId LIMIT 1",
                    new { CompanyId = result.Branding.Id });
                if (!string.IsNullOrWhiteSpace(trendingRaw))
                {
                    result.TrendingSearches = trendingRaw
                        .Split(new[] { ',' }, System.StringSplitOptions.RemoveEmptyEntries)
                        .Select(s => s.Trim())
                        .Where(s => s.Length > 0)
                        .ToList();
                }
                else
                {
                    result.TrendingSearches = new List<string> { "Shock Absorbers", "Brake Pads", "Monoshock", "Front Fork", "Damper Assembly", "Disc Kits" };
                }
            }
            catch
            {
                result.TrendingSearches = new List<string> { "Shock Absorbers", "Brake Pads", "Monoshock", "Front Fork", "Damper Assembly", "Disc Kits" };
            }

            return result;
        }

        private static bool _searchTablesEnsured = false;
        private static async Task EnsureSearchTablesAsync(IDbConnection conn)
        {
            if (_searchTablesEnsured) return;
            try
            {
                await conn.ExecuteAsync(@"
                    CREATE TABLE IF NOT EXISTS customer_search_history (
                        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
                        company_id INT UNSIGNED NOT NULL,
                        customer_id INT UNSIGNED NOT NULL,
                        search_term VARCHAR(255) NOT NULL,
                        search_count INT UNSIGNED NOT NULL DEFAULT 1,
                        created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                        UNIQUE KEY uk_cust_term (company_id, customer_id, search_term),
                        INDEX idx_cust_recent (company_id, customer_id, updated_at DESC)
                    );

                    CREATE TABLE IF NOT EXISTS cms_search_settings (
                        company_id INT UNSIGNED PRIMARY KEY,
                        trending_searches TEXT NOT NULL,
                        updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                    );

                    INSERT IGNORE INTO cms_search_settings (company_id, trending_searches) 
                    VALUES (1, 'Shock Absorbers, Brake Pads, Monoshock, Front Fork, Damper Assembly, Disc Kits');
                ");
                _searchTablesEnsured = true;
            }
            catch
            {
                // Silently continue if table already exists or permission restricted
            }
        }

        private static List<string> GetTokenVariations(string rawToken)
        {
            var token = (rawToken ?? "").Trim().ToLower();
            var list = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            if (string.IsNullOrWhiteSpace(token)) return list.ToList();
            list.Add(token);

            if (token.Length <= 2) return list.ToList();

            // Plural -> Singular stemming
            if (token.EndsWith("ers") && token.Length > 4)
            {
                list.Add(token.Substring(0, token.Length - 1)); // absorbers -> absorber
                list.Add(token.Substring(0, token.Length - 3)); // absorbers -> absorb
            }
            else if (token.EndsWith("ies") && token.Length > 4)
            {
                list.Add(token.Substring(0, token.Length - 3) + "y"); // assemblies -> assembly
            }
            else if (token.EndsWith("es") && token.Length > 3)
            {
                list.Add(token.Substring(0, token.Length - 2)); // boxes -> box
                list.Add(token.Substring(0, token.Length - 1));
            }
            else if (token.EndsWith("s") && !token.EndsWith("ss") && token.Length > 3)
            {
                list.Add(token.Substring(0, token.Length - 1)); // pads -> pad, shocks -> shock, struts -> strut
            }

            // Singular -> Plural expansion
            if (token.EndsWith("er"))
            {
                list.Add(token + "s"); // absorber -> absorbers
                if (token.Length > 4) list.Add(token.Substring(0, token.Length - 2)); // absorber -> absorb
            }
            else if (token.EndsWith("y") && token.Length > 2)
            {
                list.Add(token.Substring(0, token.Length - 1) + "ies"); // assembly -> assemblies
            }
            else if (!token.EndsWith("s"))
            {
                list.Add(token + "s"); // pad -> pads, shock -> shocks, strut -> struts, disc -> discs, kit -> kits
            }

            return list.ToList();
        }

        private static void NormalizeSlugs(IEnumerable<PublicProductDto> items)
        {
            foreach (var item in items)
            {
                if (string.IsNullOrWhiteSpace(item.Slug))
                {
                    item.Slug = !string.IsNullOrWhiteSpace(item.ProductName)
                        ? item.ProductName.Trim().ToLower().Replace(" ", "-").Replace("/", "-")
                        : item.Id.ToString();
                }
            }
        }

        private class CollectionProductMapper : PublicProductDto
        {
            public int CollectionId { get; set; }
        }

        public async Task<(IEnumerable<PublicProductDto> Items, int TotalCount)> SearchProductsAsync(int companyId, string search, string nodeIds, string sortBy, int page, int pageSize, bool featured = false, decimal? minPrice = null, decimal? maxPrice = null)
        {
            using var conn = new MySqlConnection(_connStr);
            var cleanSearch = (search ?? "").Trim();

            // If empty search, use fast stored procedure
            if (string.IsNullOrWhiteSpace(cleanSearch))
            {
                var p = new { p_company_id = companyId, p_search = "", p_node_ids = nodeIds ?? "", p_sort_by = sortBy ?? "newest", p_page = page, p_page_size = pageSize, p_featured = featured, p_min_price = minPrice, p_max_price = maxPrice };
                using var multi = await conn.QueryMultipleAsync("sp_Public_Product_Search", p, commandType: CommandType.StoredProcedure);
                int total = await multi.ReadSingleOrDefaultAsync<int>();
                var prods = (await multi.ReadAsync<PublicProductDto>()).ToList();
                NormalizeSlugs(prods);
                return (prods, total);
            }

            // Intelligent Search Engine:
            // 1. Tokenize words
            var tokens = cleanSearch
                .Split(new[] { ' ', ',', '-', '/', '+', '&' }, System.StringSplitOptions.RemoveEmptyEntries)
                .Select(t => t.Trim().ToLower())
                .Where(t => t.Length > 0)
                .Distinct()
                .Take(5)
                .ToList();

            var queryParams = new DynamicParameters();
            queryParams.Add("companyId", companyId);
            queryParams.Add("cleanSearch", cleanSearch);
            queryParams.Add("nodeIds", string.IsNullOrWhiteSpace(nodeIds) ? "" : nodeIds);
            queryParams.Add("minPrice", minPrice);
            queryParams.Add("maxPrice", maxPrice);
            queryParams.Add("pageSize", pageSize);
            queryParams.Add("offset", (page - 1) * pageSize);

            // 2. Build token variation clauses (Conjunction AND)
            var tokenClauses = new List<string>();
            int tokenIdx = 0;
            foreach (var token in tokens)
            {
                var variations = GetTokenVariations(token);
                var varClauses = new List<string>();
                int varIdx = 0;
                foreach (var v in variations)
                {
                    var paramName = $"p_t_{tokenIdx}_{varIdx}";
                    queryParams.Add(paramName, $"%{v}%");
                    varClauses.Add($"(p.product_name LIKE @{paramName} OR p.sku LIKE @{paramName} OR phn.node_name LIKE @{paramName} OR p.small_description LIKE @{paramName})");
                    varIdx++;
                }
                tokenClauses.Add("(" + string.Join(" OR ", varClauses) + ")");
                tokenIdx++;
            }

            var searchCondition = tokenClauses.Count > 0 ? string.Join(" AND ", tokenClauses) : "1=1";

            var baseWhere = @"
                WHERE p.company_id = @companyId 
                  AND p.status = 'Active' 
                  AND " + searchCondition + @"
                  AND (@nodeIds = '' OR FIND_IN_SET(phm.node_id, @nodeIds))
                  AND (@minPrice IS NULL OR p.selling_price >= @minPrice)
                  AND (@maxPrice IS NULL OR p.selling_price <= @maxPrice)";

            var countSql = @"
                SELECT COUNT(DISTINCT p.id) 
                FROM products p 
                LEFT JOIN product_hierarchy_mapping phm ON p.id = phm.product_id 
                LEFT JOIN product_hierarchy_nodes phn ON phm.node_id = phn.id " + baseWhere;

            int totalCount = await conn.ExecuteScalarAsync<int>(countSql, queryParams);

            // Fallback: If strict AND conjunction yields 0 results and query has multiple tokens, try OR conjunction
            if (totalCount == 0 && tokens.Count > 1)
            {
                searchCondition = "(" + string.Join(" OR ", tokenClauses) + ")";
                baseWhere = @"
                    WHERE p.company_id = @companyId 
                      AND p.status = 'Active' 
                      AND " + searchCondition + @"
                      AND (@nodeIds = '' OR FIND_IN_SET(phm.node_id, @nodeIds))
                      AND (@minPrice IS NULL OR p.selling_price >= @minPrice)
                      AND (@maxPrice IS NULL OR p.selling_price <= @maxPrice)";

                countSql = @"
                    SELECT COUNT(DISTINCT p.id) 
                    FROM products p 
                    LEFT JOIN product_hierarchy_mapping phm ON p.id = phm.product_id 
                    LEFT JOIN product_hierarchy_nodes phn ON phm.node_id = phn.id " + baseWhere;

                totalCount = await conn.ExecuteScalarAsync<int>(countSql, queryParams);
            }

            var orderClause = sortBy switch
            {
                "price_low" or "price_asc" => "p.selling_price ASC",
                "price_high" or "price_desc" => "p.selling_price DESC",
                "name" => "p.product_name ASC",
                _ => "relevance_score DESC, p.created_at DESC, p.id DESC"
            };

            var selectSql = $@"
                SELECT 
                    p.id, 
                    p.product_name AS ProductName, 
                    p.sku AS Sku, 
                    p.slug AS Slug, 
                    p.mrp AS Mrp, 
                    p.selling_price AS SellingPrice, 
                    p.small_description AS SmallDescription, 
                    (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = p.id AND pi.is_primary = 1 LIMIT 1) AS PrimaryImageUrl, 
                    GROUP_CONCAT(DISTINCT phn.node_name SEPARATOR ', ') AS Categories,
                    GROUP_CONCAT(DISTINCT phm.node_id SEPARATOR ',') AS NodeIds,
                    COALESCE((SELECT SUM(ws.available_qty) FROM warehouse_stock ws WHERE ws.product_id = p.id), 12) AS AvailableQty,
                    (
                        (CASE WHEN LOWER(p.product_name) LIKE CONCAT('%', LOWER(@cleanSearch), '%') THEN 100 ELSE 0 END) +
                        (CASE WHEN LOWER(p.product_name) LIKE CONCAT(LOWER(@cleanSearch), '%') THEN 50 ELSE 0 END) +
                        (CASE WHEN LOWER(p.sku) = LOWER(@cleanSearch) THEN 80 ELSE 0 END) +
                        (CASE WHEN LOWER(p.sku) LIKE CONCAT('%', LOWER(@cleanSearch), '%') THEN 40 ELSE 0 END)
                    ) AS relevance_score
                FROM products p 
                LEFT JOIN product_hierarchy_mapping phm ON p.id = phm.product_id 
                LEFT JOIN product_hierarchy_nodes phn ON phm.node_id = phn.id 
                {baseWhere}
                GROUP BY p.id 
                ORDER BY {orderClause}
                LIMIT @pageSize OFFSET @offset;";

            var items = (await conn.QueryAsync<PublicProductDto>(selectSql, queryParams)).ToList();
            NormalizeSlugs(items);

            // Heal missing slugs in background
            _ = conn.ExecuteAsync(@"
                UPDATE products 
                SET slug = LOWER(REPLACE(REPLACE(REPLACE(TRIM(product_name), ' ', '-'), '/', '-'), '&', 'and'))
                WHERE (slug IS NULL OR slug = '' OR slug = ' ') AND company_id = @companyId;
            ", new { companyId });

            return (items, totalCount);
        }

        public async Task<PublicCatalogFiltersDto> GetCatalogFiltersAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            using var multi = await conn.QueryMultipleAsync("sp_Public_Catalog_GetFilters", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
            var result = new PublicCatalogFiltersDto();
            result.Levels = (await multi.ReadAsync<PublicFilterLevelDto>()).ToList();
            result.Nodes = (await multi.ReadAsync<PublicFilterNodeDto>()).ToList();
            return result;
        }

        public async Task<ProductDetailDto?> GetProductDetailAsync(int companyId, string slug)
        {
            using var conn = new MySqlConnection(_connStr);
            
            // Support both text slug and numeric ID fallback
            int parsedId = 0;
            bool isNumeric = int.TryParse(slug, out parsedId);

            var productId = await conn.QueryFirstOrDefaultAsync<int?>(
                @"SELECT id FROM products 
                  WHERE ((slug = @slug AND slug != '') OR (@isNumeric = 1 AND id = @parsedId)) 
                    AND company_id = @companyId 
                  LIMIT 1",
                new { slug = slug ?? "", companyId, parsedId, isNumeric = isNumeric ? 1 : 0 });

            // If not matched by exact slug or id, attempt matching by slugified product_name or sku
            if (!productId.HasValue && !string.IsNullOrWhiteSpace(slug))
            {
                productId = await conn.QueryFirstOrDefaultAsync<int?>(@"
                    SELECT id FROM products 
                    WHERE (LOWER(REPLACE(REPLACE(REPLACE(TRIM(product_name), ' ', '-'), '/', '-'), '&', 'and')) = LOWER(@slug)
                           OR LOWER(sku) = LOWER(@slug))
                      AND company_id = @companyId 
                    LIMIT 1",
                    new { slug, companyId });
            }

            if (!productId.HasValue) return null;

            // Reuse existing sp_Catalog_Product_GetById but it's restricted to CompanyId
            using var multi = await conn.QueryMultipleAsync("sp_Catalog_Product_GetById", new { p_company_id = companyId, p_id = productId.Value }, commandType: CommandType.StoredProcedure);
            var detail = new ProductDetailDto();
            detail.Product = await multi.ReadSingleOrDefaultAsync<ProductDto>();
            if (detail.Product != null)
            {
                // Ensure slug is never empty on returned product
                if (string.IsNullOrWhiteSpace(detail.Product.Slug))
                {
                    detail.Product.Slug = !string.IsNullOrWhiteSpace(detail.Product.ProductName)
                        ? detail.Product.ProductName.Trim().ToLower().Replace(" ", "-").Replace("/", "-")
                        : detail.Product.Id.ToString();
                }

                detail.HierarchyMappings = (await multi.ReadAsync<ProductHierarchyMappingDto>()).ToList();
                detail.Images = (await multi.ReadAsync<ProductImageDto>()).ToList();
                detail.Documents = (await multi.ReadAsync<ProductDocumentDto>()).ToList();
                detail.Variants = (await multi.ReadAsync<ProductVariantDto>()).ToList();

                if (string.IsNullOrEmpty(detail.Product.PrimaryImageUrl) && detail.Images.Count > 0)
                {
                    detail.Product.PrimaryImageUrl = detail.Images.FirstOrDefault(i => i.IsPrimary)?.ImageUrl ?? detail.Images.FirstOrDefault()?.ImageUrl;
                }
            }
            return detail;
        }

        public async Task<IEnumerable<PublicProductDto>> GetRelatedProductsAsync(int companyId, int productId, int limit)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<PublicProductDto>("sp_Public_Catalog_GetRelatedProducts", 
                new { p_company_id = companyId, p_product_id = productId, p_limit = limit }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<dynamic>> GetFaqsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<dynamic>("sp_Public_CMS_GetFaqs", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<dynamic>> GetTestimonialsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync("SELECT * FROM cms_testimonials WHERE company_id = @companyId AND is_active = 1 ORDER BY sort_order", new { companyId });
        }

        public async Task<PageDto?> GetPageAsync(int companyId, string slug)
        {
            using var conn = new MySqlConnection(_connStr);
            var sql = @"SELECT 
                            id AS Id, 
                            title AS Title, 
                            slug AS Slug, 
                            content AS Content, 
                            meta_title AS MetaTitle, 
                            meta_description AS MetaDescription, 
                            is_active AS IsActive
                        FROM cms_pages 
                        WHERE company_id = @companyId AND slug = @slug AND is_active = 1";
            return await conn.QueryFirstOrDefaultAsync<PageDto>(sql, new { companyId, slug });
        }

        public async Task<int> SaveEnquiryAsync(int companyId, PublicEnquiryDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_name", dto.Name);
            p.Add("p_email", dto.Email);
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_subject", dto.Subject ?? (dto.Products.Count > 0 ? $"Product Enquiry - {dto.Products.Count} item(s)" : "General Enquiry"));

            var msg = dto.Message ?? string.Empty;
            if (!string.IsNullOrEmpty(dto.CompanyName)) msg = $"Company: {dto.CompanyName}\n" + msg;
            if (!string.IsNullOrEmpty(dto.City)) msg = msg + $"\nCity: {dto.City}";
            if (dto.Products.Count > 0)
            {
                msg += "\n\nProducts Enquired:\n" + string.Join("\n", dto.Products.Select(pr => $"- {pr.ProductName} (SKU: {pr.Sku})"));
            }

            p.Add("p_message", msg);
            p.Add("p_source", dto.Source ?? "Website");
            p.Add("p_lead_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Public_Enquiry_Save", p, commandType: CommandType.StoredProcedure);
            return p.Get<int>("p_lead_id");
        }

        public async Task<dynamic> GetCustomerByEmailAsync(string email)
        {
            using var conn = new MySqlConnection(_connStr);
            var query = @"
                SELECT c.id, c.company_id, c.customer_name as Name, c.email, c.mobile, c.password_hash, c.status, comp.company_code
                FROM customers c
                JOIN companies comp ON c.company_id = comp.id
                WHERE (c.email = @email OR c.mobile = @email) AND c.is_deleted = 0 AND c.password_hash IS NOT NULL";
            return await conn.QueryFirstOrDefaultAsync<dynamic>(query, new { email });
        }

        public async Task<dynamic> GetDealerByEmailAsync(string email)
        {
            using var conn = new MySqlConnection(_connStr);
            var query = @"
                SELECT d.id, d.company_id, d.dealer_name as Name, d.email, d.mobile, d.password_hash, d.status, comp.company_code
                FROM dealers d
                JOIN companies comp ON d.company_id = comp.id
                WHERE (d.email = @email OR d.mobile = @email) AND d.is_deleted = 0 AND d.password_hash IS NOT NULL";
            return await conn.QueryFirstOrDefaultAsync<dynamic>(query, new { email });
        }

        public async Task<int> CreateCustomerAsync(int companyId, PublicSignupRequestDto dto, string passwordHash)
        {
            using var conn = new MySqlConnection(_connStr);
            var customerCode = "CUST-" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var query = @"
                INSERT INTO customers (company_id, customer_code, customer_name, email, mobile, password_hash, status, created_at)
                VALUES (@companyId, @customerCode, @Name, @Email, @Mobile, @passwordHash, 'Active', UTC_TIMESTAMP());
                SELECT LAST_INSERT_ID();";
            return await conn.ExecuteScalarAsync<int>(query, new { companyId, customerCode, dto.Name, dto.Email, dto.Mobile, passwordHash });
        }

        public async Task<int> CreateDealerAsync(int companyId, PublicSignupRequestDto dto, string passwordHash, string status = "Active")
        {
            using var conn = new MySqlConnection(_connStr);
            var dealerCode = "DLR-" + DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
            var query = @"
                INSERT INTO dealers (company_id, dealer_code, dealer_name, email, mobile, password_hash, status, created_at)
                VALUES (@companyId, @dealerCode, @Name, @Email, @Mobile, @passwordHash, @status, UTC_TIMESTAMP());
                SELECT LAST_INSERT_ID();";
            var dealerId = await conn.ExecuteScalarAsync<int>(query, new { companyId, dealerCode, dto.Name, dto.Email, dto.Mobile, passwordHash, status });
            
            // Create default dealer_credit record
            var creditQuery = @"
                INSERT INTO dealer_credit (company_id, dealer_id, credit_limit, available_credit)
                VALUES (@companyId, @dealerId, 0, 0);";
            await conn.ExecuteAsync(creditQuery, new { companyId, dealerId });
            
            return dealerId;
        }

        public async Task<int> GetLoyaltyBalanceAsync(int companyId, int customerId)
        {
            using var conn = new MySqlConnection(_connStr);
            var sql = "SELECT balance_after FROM customer_loyalty_ledger WHERE company_id = @companyId AND customer_id = @customerId ORDER BY id DESC LIMIT 1";
            return await conn.ExecuteScalarAsync<int?>(sql, new { companyId, customerId }) ?? 0;
        }

        public async Task AddLoyaltyTransactionAsync(int companyId, int customerId, int? orderId, int earned, int redeemed, string description)
        {
            using var conn = new MySqlConnection(_connStr);
            var currentBalance = await GetLoyaltyBalanceAsync(companyId, customerId);
            var newBalance = Math.Max(0, currentBalance + earned - redeemed);
            var sql = @"INSERT INTO customer_loyalty_ledger (company_id, customer_id, order_id, points_earned, points_redeemed, balance_after, description, created_at)
                        VALUES (@companyId, @customerId, @orderId, @earned, @redeemed, @newBalance, @description, UTC_TIMESTAMP())";
            await conn.ExecuteAsync(sql, new { companyId, customerId, orderId, earned, redeemed, newBalance, description });
        }

        public async Task<dynamic?> GetDealerCreditAsync(int companyId, int dealerId)
        {
            using var conn = new MySqlConnection(_connStr);
            var sql = @"SELECT credit_limit as CreditLimit, available_credit as AvailableCredit, outstanding_amount as OutstandingAmount, overdue_amount as OverdueAmount
                        FROM dealer_credit WHERE company_id = @companyId AND dealer_id = @dealerId LIMIT 1";
            return await conn.QueryFirstOrDefaultAsync<dynamic>(sql, new { companyId, dealerId });
        }

        public async Task<(int Id, string OrderNumber, string Error)> PlaceOrderAsync(int companyId, int userId, string userType, PublicCheckoutRequestDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            if (conn.State == ConnectionState.Closed) conn.Open();
            using var transaction = conn.BeginTransaction();

            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", 0);
                p.Add("p_company_id", companyId);
                p.Add("p_order_number", "", dbType: DbType.String, size: 50, direction: ParameterDirection.InputOutput);
                p.Add("p_order_date", System.DateTime.UtcNow);
                p.Add("p_order_source", "Website");
                p.Add("p_order_type", "Standard");
                
                int? customerId = userType == "Customer" ? userId : (int?)null;
                int? dealerId = userType == "Dealer" ? userId : (int?)null;
                
                p.Add("p_customer_id", customerId);
                p.Add("p_dealer_id", dealerId);
                p.Add("p_sales_executive_id", null);
                
                // Populate addresses if sent as ShippingAddress / BillingAddress
                if (dto.Addresses == null) dto.Addresses = new List<CRMCommerce.MODEL.DTOs.SaveOrderAddressDto>();
                if (dto.Addresses.Count == 0)
                {
                    if (dto.ShippingAddress != null)
                    {
                        dto.ShippingAddress.AddressType = "Shipping";
                        dto.Addresses.Add(dto.ShippingAddress);
                    }
                    if (dto.BillingAddress != null)
                    {
                        dto.BillingAddress.AddressType = "Billing";
                        dto.Addresses.Add(dto.BillingAddress);
                    }
                }

                // Ensure item rates are populated
                if (dto.Items != null)
                {
                    foreach (var itm in dto.Items)
                    {
                        if (itm.Rate == 0 && itm.UnitPrice > 0)
                            itm.Rate = itm.UnitPrice;
                    }
                }

                bool isOnlineGateway = (dto.PaymentGateway != null && !dto.PaymentGateway.Equals("COD", StringComparison.OrdinalIgnoreCase)) ||
                                       (dto.PaymentMode != null && !dto.PaymentMode.Equals("COD", StringComparison.OrdinalIgnoreCase));

                string orderStatus = isOnlineGateway ? "Pending Payment" : "New";
                string paymentMode = dto.PaymentGateway ?? dto.PaymentMode ?? "Online";

                p.Add("p_payment_mode", paymentMode);
                p.Add("p_order_status", orderStatus);
                p.Add("p_remarks", dto.Remarks);
                
                int totalQty = dto.Items?.Sum(i => i.Quantity) ?? 0;
                decimal totalAmount = dto.Items?.Sum(i => i.Quantity * i.Rate) ?? 0;
                
                p.Add("p_total_qty", totalQty);
                p.Add("p_total_amount", totalAmount);
                p.Add("p_discount_amount", 0);
                p.Add("p_tax_amount", 0);
                p.Add("p_shipping_charge", 0);
                p.Add("p_net_amount", totalAmount);
                p.Add("p_created_by_employee", null);
                p.Add("p_created_on_behalf_of", null);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_Commerce_Order_Save", p, transaction, commandType: CommandType.StoredProcedure);

                var error = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(error))
                {
                    transaction.Rollback();
                    return (0, null, error);
                }

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var orderNumber = p.Get<string>("p_order_number");

                // Save line items
                if (dto.Items != null)
                {
                    foreach (var item in dto.Items)
                    {
                        var ip = new DynamicParameters();
                        ip.Add("p_order_id", newId);
                        ip.Add("p_product_id", item.ProductId);
                        ip.Add("p_variant_id", null);
                        ip.Add("p_quantity", item.Quantity);
                        ip.Add("p_rate", item.Rate);
                        ip.Add("p_discount", 0);
                        ip.Add("p_tax", 0);
                        ip.Add("p_amount", item.Quantity * item.Rate);
                        ip.Add("p_net_amount", item.Quantity * item.Rate);

                        await conn.ExecuteAsync("sp_Commerce_Order_Item_Save", ip, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                // Save Address snapshots
                if (dto.Addresses != null)
                {
                    foreach (var addr in dto.Addresses)
                    {
                        var ap = new DynamicParameters();
                        ap.Add("p_order_id", newId);
                        ap.Add("p_address_type", addr.AddressType ?? "Shipping");
                        ap.Add("p_contact_person", addr.ContactPerson);
                        ap.Add("p_mobile", addr.Mobile);
                        ap.Add("p_address_line1", addr.AddressLine1);
                        ap.Add("p_address_line2", addr.AddressLine2);
                        ap.Add("p_landmark", addr.Landmark);
                        ap.Add("p_city", addr.City);
                        ap.Add("p_state", addr.State);
                        ap.Add("p_country", addr.Country);
                        ap.Add("p_pincode", addr.Pincode);

                        await conn.ExecuteAsync("sp_Commerce_Order_Address_Save", ap, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                transaction.Commit();
                return (newId, orderNumber, null);
            }
            catch (System.Exception ex)
            {
                transaction.Rollback();
                return (0, null, ex.Message);
            }
        }

        public async Task<IEnumerable<string>> GetCustomerRecentSearchesAsync(int companyId, int customerId)
        {
            using var conn = new MySqlConnection(_connStr);
            await EnsureSearchTablesAsync(conn);
            return await conn.QueryAsync<string>(@"
                SELECT search_term 
                FROM customer_search_history 
                WHERE company_id = @companyId AND customer_id = @customerId 
                ORDER BY updated_at DESC 
                LIMIT 8", new { companyId, customerId });
        }

        public async Task SaveCustomerRecentSearchAsync(int companyId, int customerId, string searchTerm)
        {
            if (string.IsNullOrWhiteSpace(searchTerm)) return;
            using var conn = new MySqlConnection(_connStr);
            await EnsureSearchTablesAsync(conn);
            var clean = searchTerm.Trim();
            await conn.ExecuteAsync(@"
                INSERT INTO customer_search_history (company_id, customer_id, search_term, search_count, updated_at)
                VALUES (@companyId, @customerId, @clean, 1, NOW())
                ON DUPLICATE KEY UPDATE search_count = search_count + 1, updated_at = NOW();

                DELETE FROM customer_search_history 
                WHERE company_id = @companyId AND customer_id = @customerId 
                  AND id NOT IN (
                      SELECT id FROM (
                          SELECT id FROM customer_search_history 
                          WHERE company_id = @companyId AND customer_id = @customerId 
                          ORDER BY updated_at DESC LIMIT 10
                      ) t
                  );
            ", new { companyId, customerId, clean });
        }

        public async Task ClearCustomerRecentSearchesAsync(int companyId, int customerId)
        {
            using var conn = new MySqlConnection(_connStr);
            await EnsureSearchTablesAsync(conn);
            await conn.ExecuteAsync(
                "DELETE FROM customer_search_history WHERE company_id = @companyId AND customer_id = @customerId",
                new { companyId, customerId });
        }

        public async Task<string> GetTrendingSearchesAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await EnsureSearchTablesAsync(conn);
            var result = await conn.QueryFirstOrDefaultAsync<string>(
                "SELECT trending_searches FROM cms_search_settings WHERE company_id = @companyId LIMIT 1",
                new { companyId });
            return result ?? "Shock Absorbers, Brake Pads, Monoshock, Front Fork, Damper Assembly, Disc Kits";
        }

        public async Task SaveTrendingSearchesAsync(int companyId, string keywords)
        {
            using var conn = new MySqlConnection(_connStr);
            await EnsureSearchTablesAsync(conn);
            var clean = keywords?.Trim() ?? "";
            await conn.ExecuteAsync(@"
                INSERT INTO cms_search_settings (company_id, trending_searches, updated_at)
                VALUES (@companyId, @clean, NOW())
                ON DUPLICATE KEY UPDATE trending_searches = @clean, updated_at = NOW();
            ", new { companyId, clean });
        }
    }
}
