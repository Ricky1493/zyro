using System.Collections.Generic;
using System.IO;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IPhase3CatalogServices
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
        Task<string> ImportHierarchyNodesAsync(int companyId, int levelId, Stream excelStream, int userId);

        // Products
        Task<(int Id, string Error)> SaveProductAsync(ProductSaveRequestDto request, int companyId, int userId);
        Task<(IEnumerable<ProductDto> Items, int TotalCount)> GetAllProductsAsync(int companyId, string search, string status, int nodeId, int page, int pageSize);
        Task<ProductDetailDto> GetProductByIdAsync(int companyId, int productId);
        Task<string> UpdateProductStatusAsync(int id, int companyId, string status, int userId);
        Task<(int Id, string Error)> CloneProductAsync(int companyId, int productId, int userId);

        // Import / Export
        Task<ProductBulkImportResultDto> ImportProductsAsync(int companyId, Stream excelStream, int userId, bool upsert = true);
        Task<byte[]> GetProductImportTemplateAsync(int companyId);
        Task<byte[]> ExportProductsAsync(int companyId, string search, string status);

        // Dashboard
        Task<CatalogDashboardMetricsDto> GetDashboardMetricsAsync(int companyId);
    }
}
