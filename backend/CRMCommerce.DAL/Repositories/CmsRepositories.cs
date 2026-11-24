using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using Microsoft.Extensions.Configuration;
using MySql.Data.MySqlClient;
using Dapper;
using CRMCommerce.MODEL.DTOs.Cms;
using CRMCommerce.DAL.Interfaces;
using System.Text.RegularExpressions;
using System.Reflection;

namespace CRMCommerce.DAL.Repositories
{
    public class CmsRepositories : ICmsRepositories
    {
        private readonly string _connStr;

        public CmsRepositories(IConfiguration config)
        {
            _connStr = config.GetConnectionString("Default");
            DefaultTypeMap.MatchNamesWithUnderscores = true;
        }

        private DynamicParameters CreateSnakeCaseParameters(object dto, object additionalParams = null)
        {
            var parameters = new DynamicParameters();

            if (additionalParams != null)
            {
                foreach (var prop in additionalParams.GetType().GetProperties())
                {
                    var paramName = "p_" + Regex.Replace(prop.Name, "([a-z])([A-Z])", "$1_$2").ToLower();
                    parameters.Add(paramName, prop.GetValue(additionalParams));
                }
            }

            if (dto != null)
            {
                foreach (var prop in dto.GetType().GetProperties())
                {
                    var paramName = "p_" + Regex.Replace(prop.Name, "([a-z])([A-Z])", "$1_$2").ToLower();
                    var value = prop.GetValue(dto);
                    parameters.Add(paramName, value);
                }
            }

            return parameters;
        }

        // Homepage
        public async Task<IEnumerable<HomepageSectionDto>> GetHomepageSectionsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<HomepageSectionDto>("CALL sp_cms_homepage_section_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveHomepageSectionAsync(int id, int companyId, SaveHomepageSectionDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_homepage_section_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        // Banners
        public async Task<IEnumerable<BannerDto>> GetBannersAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<BannerDto>("CALL sp_cms_banner_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveBannerAsync(int id, int companyId, SaveBannerDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_banner_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteBannerAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_banner_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        // Featured Management
        public async Task<IEnumerable<FeaturedProductDto>> GetFeaturedProductsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<FeaturedProductDto>("CALL sp_cms_featured_product_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task SaveFeaturedProductAsync(int companyId, SaveFeaturedProductDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { CompanyId = companyId });
            await conn.ExecuteAsync("CALL sp_cms_featured_product_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteFeaturedProductAsync(int companyId, int productId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_featured_product_delete(@p_company_id, @p_product_id)", new { p_company_id = companyId, p_product_id = productId });
        }

        public async Task<IEnumerable<FeaturedCategoryDto>> GetFeaturedCategoriesAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<FeaturedCategoryDto>("CALL sp_cms_featured_category_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task SaveFeaturedCategoryAsync(int companyId, SaveFeaturedCategoryDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { CompanyId = companyId });
            await conn.ExecuteAsync("CALL sp_cms_featured_category_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteFeaturedCategoryAsync(int companyId, int categoryId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_featured_category_delete(@p_company_id, @p_category_id)", new { p_company_id = companyId, p_category_id = categoryId });
        }

        // Product Collections
        public async Task<IEnumerable<ProductCollectionDto>> GetProductCollectionsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<ProductCollectionDto>("CALL sp_cms_collection_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveProductCollectionAsync(int id, int companyId, SaveProductCollectionDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_collection_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteProductCollectionAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_collection_delete(@p_company_id, @p_id)", new { p_company_id = companyId, p_id = id });
        }

        public async Task<IEnumerable<CollectionProductDto>> GetCollectionProductsAsync(int collectionId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<CollectionProductDto>("CALL sp_cms_collection_products_list(@p_collection_id)", new { p_collection_id = collectionId });
        }

        public async Task SaveCollectionProductAsync(int collectionId, SaveCollectionProductDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { CollectionId = collectionId });
            await conn.ExecuteAsync("CALL sp_cms_collection_product_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteCollectionProductAsync(int collectionId, int productId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_collection_product_delete(@p_collection_id, @p_product_id)", new { p_collection_id = collectionId, p_product_id = productId });
        }

        // Pages
        public async Task<IEnumerable<PageDto>> GetPagesAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<PageDto>("CALL sp_cms_page_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SavePageAsync(int id, int companyId, SavePageDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_page_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeletePageAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_page_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        // Blogs
        public async Task<IEnumerable<BlogCategoryDto>> GetBlogCategoriesAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<BlogCategoryDto>("CALL sp_cms_blog_category_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveBlogCategoryAsync(int id, int companyId, SaveBlogCategoryDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_blog_category_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteBlogCategoryAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_blog_category_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        public async Task<IEnumerable<BlogPostDto>> GetBlogPostsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<BlogPostDto>("CALL sp_cms_blog_post_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveBlogPostAsync(int id, int companyId, SaveBlogPostDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_blog_post_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteBlogPostAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_blog_post_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        // Testimonials
        public async Task<IEnumerable<TestimonialDto>> GetTestimonialsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<TestimonialDto>("CALL sp_cms_testimonial_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveTestimonialAsync(int id, int companyId, SaveTestimonialDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_testimonial_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteTestimonialAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_testimonial_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        // FAQs
        public async Task<IEnumerable<FaqDto>> GetFaqsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<FaqDto>("CALL sp_cms_faq_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveFaqAsync(int id, int companyId, SaveFaqDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var parameters = CreateSnakeCaseParameters(dto, new { Id = id, CompanyId = companyId });
            return await conn.QuerySingleAsync<int>("CALL sp_cms_faq_save(" + string.Join(",", parameters.ParameterNames.Select(m => "@" + m)) + ")", parameters);
        }

        public async Task DeleteFaqAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_faq_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        // Media Library
        public async Task<IEnumerable<MediaLibraryDto>> GetMediaLibraryAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QueryAsync<MediaLibraryDto>("CALL sp_cms_media_list(@p_company_id)", new { p_company_id = companyId });
        }

        public async Task<int> SaveMediaAsync(int companyId, string fileName, string fileUrl, string fileType, string folderName, long sizeBytes)
        {
            using var conn = new MySqlConnection(_connStr);
            return await conn.QuerySingleAsync<int>("CALL sp_cms_media_save(@p_company_id, @p_file_name, @p_file_url, @p_file_type, @p_folder_name, @p_size_bytes)", 
                new { p_company_id = companyId, p_file_name = fileName, p_file_url = fileUrl, p_file_type = fileType, p_folder_name = folderName, p_size_bytes = sizeBytes });
        }

        public async Task DeleteMediaAsync(int id, int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.ExecuteAsync("CALL sp_cms_media_delete(@p_id, @p_company_id)", new { p_id = id, p_company_id = companyId });
        }

        // Menus
        public async Task<IEnumerable<CmsMenuDto>> GetMenusAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            var sql = "SELECT id as Id, menu_type as Type, parent_id as ParentId, label as Label, url as Url, new_tab as NewTab, sort_order as `Order` FROM cms_menus WHERE company_id = @companyId ORDER BY sort_order";
            return await conn.QueryAsync<CmsMenuDto>(sql, new { companyId });
        }

        public async Task SaveMenusAsync(int companyId, IEnumerable<CmsMenuDto> menus)
        {
            using var conn = new MySqlConnection(_connStr);
            await conn.OpenAsync();
            using var tx = await conn.BeginTransactionAsync();
            try {
                await conn.ExecuteAsync("DELETE FROM cms_menus WHERE company_id = @companyId", new { companyId }, tx);
                
                var insertSql = @"INSERT INTO cms_menus (id, company_id, menu_type, parent_id, label, url, new_tab, sort_order) 
                                  VALUES (@Id, @CompanyId, @Type, @ParentId, @Label, @Url, @NewTab, @Order)";
                
                var parameters = new List<dynamic>();
                foreach(var m in menus) {
                    parameters.Add(new {
                        Id = m.Id,
                        CompanyId = companyId,
                        Type = m.Type,
                        ParentId = string.IsNullOrEmpty(m.ParentId) ? null : m.ParentId,
                        Label = m.Label,
                        Url = m.Url,
                        NewTab = m.NewTab ? 1 : 0,
                        Order = m.Order
                    });
                }
                
                if (parameters.Count > 0) {
                    await conn.ExecuteAsync(insertSql, parameters, tx);
                }
                
                await tx.CommitAsync();
            } catch {
                await tx.RollbackAsync();
                throw;
            }
        }

        // Footer Settings
        public async Task<FooterSettingsDto> GetFooterSettingsAsync(int companyId)
        {
            using var conn = new MySqlConnection(_connStr);
            var sql = @"SELECT 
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
                        WHERE company_id = @companyId";
            return await conn.QueryFirstOrDefaultAsync<FooterSettingsDto>(sql, new { companyId }) ?? new FooterSettingsDto();
        }

        public async Task SaveFooterSettingsAsync(int companyId, FooterSettingsDto dto)
        {
            using var conn = new MySqlConnection(_connStr);
            var sql = @"INSERT INTO cms_footer_settings (
                            company_id, col1_title, col2_title, col3_title, col4_title,
                            footer_description, copyright_text, address, email, phone, whatsapp, 
                            google_map_url, social_facebook, social_twitter, social_instagram, social_linkedin
                        ) VALUES (
                            @companyId, @Col1Title, @Col2Title, @Col3Title, @Col4Title,
                            @FooterDescription, @CopyrightText, @Address, @Email, @Phone, @Whatsapp,
                            @GoogleMapUrl, @SocialFacebook, @SocialTwitter, @SocialInstagram, @SocialLinkedIn
                        ) ON DUPLICATE KEY UPDATE
                            col1_title = VALUES(col1_title),
                            col2_title = VALUES(col2_title),
                            col3_title = VALUES(col3_title),
                            col4_title = VALUES(col4_title),
                            footer_description = VALUES(footer_description),
                            copyright_text = VALUES(copyright_text),
                            address = VALUES(address),
                            email = VALUES(email),
                            phone = VALUES(phone),
                            whatsapp = VALUES(whatsapp),
                            google_map_url = VALUES(google_map_url),
                            social_facebook = VALUES(social_facebook),
                            social_twitter = VALUES(social_twitter),
                            social_instagram = VALUES(social_instagram),
                            social_linkedin = VALUES(social_linkedin)";
            
            await conn.ExecuteAsync(sql, new {
                companyId,
                dto.Col1Title,
                dto.Col2Title,
                dto.Col3Title,
                dto.Col4Title,
                dto.FooterDescription,
                dto.CopyrightText,
                dto.Address,
                dto.Email,
                dto.Phone,
                dto.Whatsapp,
                dto.GoogleMapUrl,
                dto.SocialFacebook,
                dto.SocialTwitter,
                dto.SocialInstagram,
                dto.SocialLinkedIn
            });
        }
    }
}
