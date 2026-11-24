using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs.Cms;

namespace CRMCommerce.DAL.Interfaces
{
    public interface ICmsRepositories
    {
        // Homepage
        Task<IEnumerable<HomepageSectionDto>> GetHomepageSectionsAsync(int companyId);
        Task<int> SaveHomepageSectionAsync(int id, int companyId, SaveHomepageSectionDto dto);

        // Banners
        Task<IEnumerable<BannerDto>> GetBannersAsync(int companyId);
        Task<int> SaveBannerAsync(int id, int companyId, SaveBannerDto dto);
        Task DeleteBannerAsync(int id, int companyId);

        // Featured Management
        Task<IEnumerable<FeaturedProductDto>> GetFeaturedProductsAsync(int companyId);
        Task SaveFeaturedProductAsync(int companyId, SaveFeaturedProductDto dto);
        Task DeleteFeaturedProductAsync(int companyId, int productId);

        Task<IEnumerable<FeaturedCategoryDto>> GetFeaturedCategoriesAsync(int companyId);
        Task SaveFeaturedCategoryAsync(int companyId, SaveFeaturedCategoryDto dto);
        Task DeleteFeaturedCategoryAsync(int companyId, int categoryId);

        // Product Collections
        Task<IEnumerable<ProductCollectionDto>> GetProductCollectionsAsync(int companyId);
        Task<int> SaveProductCollectionAsync(int id, int companyId, SaveProductCollectionDto dto);
        Task DeleteProductCollectionAsync(int id, int companyId);

        Task<IEnumerable<CollectionProductDto>> GetCollectionProductsAsync(int collectionId);
        Task SaveCollectionProductAsync(int collectionId, SaveCollectionProductDto dto);
        Task DeleteCollectionProductAsync(int collectionId, int productId);

        // Pages
        Task<IEnumerable<PageDto>> GetPagesAsync(int companyId);
        Task<int> SavePageAsync(int id, int companyId, SavePageDto dto);
        Task DeletePageAsync(int id, int companyId);

        // Blogs
        Task<IEnumerable<BlogCategoryDto>> GetBlogCategoriesAsync(int companyId);
        Task<int> SaveBlogCategoryAsync(int id, int companyId, SaveBlogCategoryDto dto);
        Task DeleteBlogCategoryAsync(int id, int companyId);

        Task<IEnumerable<BlogPostDto>> GetBlogPostsAsync(int companyId);
        Task<int> SaveBlogPostAsync(int id, int companyId, SaveBlogPostDto dto);
        Task DeleteBlogPostAsync(int id, int companyId);

        // Testimonials
        Task<IEnumerable<TestimonialDto>> GetTestimonialsAsync(int companyId);
        Task<int> SaveTestimonialAsync(int id, int companyId, SaveTestimonialDto dto);
        Task DeleteTestimonialAsync(int id, int companyId);

        // FAQs
        Task<IEnumerable<FaqDto>> GetFaqsAsync(int companyId);
        Task<int> SaveFaqAsync(int id, int companyId, SaveFaqDto dto);
        Task DeleteFaqAsync(int id, int companyId);

        // Media Library
        Task<IEnumerable<MediaLibraryDto>> GetMediaLibraryAsync(int companyId);
        Task<int> SaveMediaAsync(int companyId, string fileName, string fileUrl, string fileType, string folderName, long sizeBytes);
        Task DeleteMediaAsync(int id, int companyId);

        // Menus
        Task<IEnumerable<CmsMenuDto>> GetMenusAsync(int companyId);
        Task SaveMenusAsync(int companyId, IEnumerable<CmsMenuDto> menus);

        // Footer Settings
        Task<FooterSettingsDto> GetFooterSettingsAsync(int companyId);
        Task SaveFooterSettingsAsync(int companyId, FooterSettingsDto dto);
    }
}
