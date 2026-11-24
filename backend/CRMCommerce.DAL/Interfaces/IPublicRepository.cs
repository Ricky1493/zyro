using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;
using CRMCommerce.MODEL.DTOs.Public;
using CRMCommerce.MODEL.DTOs.Cms;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IPublicRepository
    {
        Task<PublicCompanyInitDto?> GetCompanyInitAsync(string host, string? companyCode);
        Task<PublicCompanyConfigDto?> GetCompanyConfigAsync(string host, string? companyCode);
        Task<(IEnumerable<PublicProductDto> Items, int TotalCount)> SearchProductsAsync(int companyId, string search, string nodeIds, string sortBy, int page, int pageSize, bool featured = false, decimal? minPrice = null, decimal? maxPrice = null);
        Task<PublicCatalogFiltersDto> GetCatalogFiltersAsync(int companyId);
        Task<ProductDetailDto?> GetProductDetailAsync(int companyId, string slug);
        Task<IEnumerable<PublicProductDto>> GetRelatedProductsAsync(int companyId, int productId, int limit);
        Task<IEnumerable<dynamic>> GetFaqsAsync(int companyId);
        Task<IEnumerable<dynamic>> GetTestimonialsAsync(int companyId);
        Task<PageDto?> GetPageAsync(int companyId, string slug);
        Task<int> SaveEnquiryAsync(int companyId, PublicEnquiryDto dto);
        Task<dynamic> GetCustomerByEmailAsync(string email);
        Task<dynamic> GetDealerByEmailAsync(string email);
        Task<int> CreateCustomerAsync(int companyId, PublicSignupRequestDto dto, string passwordHash);
        Task<int> CreateDealerAsync(int companyId, PublicSignupRequestDto dto, string passwordHash, string status = "Active");
        Task<int> GetLoyaltyBalanceAsync(int companyId, int customerId);
        Task AddLoyaltyTransactionAsync(int companyId, int customerId, int? orderId, int earned, int redeemed, string description);
        Task<dynamic?> GetDealerCreditAsync(int companyId, int dealerId);
        Task<(int Id, string OrderNumber, string Error)> PlaceOrderAsync(int companyId, int userId, string userType, PublicCheckoutRequestDto dto);
        Task<IEnumerable<string>> GetCustomerRecentSearchesAsync(int companyId, int customerId);
        Task SaveCustomerRecentSearchAsync(int companyId, int customerId, string searchTerm);
        Task ClearCustomerRecentSearchesAsync(int companyId, int customerId);
        Task<string> GetTrendingSearchesAsync(int companyId);
        Task SaveTrendingSearchesAsync(int companyId, string keywords);
    }
}
