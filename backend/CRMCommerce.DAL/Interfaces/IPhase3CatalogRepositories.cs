using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IPhase3CatalogRepositories
    {
        // Hierarchy Levels
        Task<(int Id, string Error)> SaveHierarchyLevelAsync(HierarchyLevelDto dto, int userId);
        Task<IEnumerable<HierarchyLevelDto>> GetHierarchyLevelsAsync(int companyId);
        Task<string> DeleteHierarchyLevelAsync(int id, int companyId);

        // Hierarchy Nodes
        Task<(int Id, string Error)> SaveHierarchyNodeAsync(HierarchyNodeDto dto, int userId);
        Task<IEnumerable<HierarchyNodeDto>> GetHierarchyNodesByLevelAsync(int companyId, int levelId, int parentId);
        Task<IEnumerable<HierarchyNodeDto>> GetAllHierarchyNodesAsync(int companyId);
        Task<string> DeleteHierarchyNodeAsync(int id, int companyId);

        // Products
        Task<(int Id, string Error)> SaveProductAsync(ProductDto dto, int userId);
        Task<ProductDto> GetProductBySkuAsync(int companyId, string sku);
        Task<(IEnumerable<ProductDto> Items, int TotalCount)> GetAllProductsAsync(int companyId, string search, string status, int nodeId, int page, int pageSize);
        Task<ProductDetailDto> GetProductByIdAsync(int companyId, int productId);
        Task<string> UpdateProductStatusAsync(int id, int companyId, string status, int userId);

        // Product Relations (images, docs, variants, hierarchy mappings)
        Task SaveProductHierarchyMappingsAsync(int productId, List<int> nodeIds, int companyId);
        Task SaveProductImagesAsync(int productId, List<ProductImageDto> images);
        Task SaveProductDocumentsAsync(int productId, List<ProductDocumentDto> documents);
        Task SaveProductVariantsAsync(int productId, List<ProductVariantDto> variants);

        // Dashboard
        Task<CatalogDashboardMetricsDto> GetDashboardMetricsAsync(int companyId);
    }
}
