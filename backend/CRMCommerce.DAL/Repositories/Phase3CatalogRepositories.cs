#nullable disable

using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using Dapper;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class Phase3CatalogRepositories : IPhase3CatalogRepositories
    {
        private readonly string _connectionString;

        public Phase3CatalogRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        // ── Hierarchy Levels ─────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveHierarchyLevelAsync(HierarchyLevelDto dto, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", dto.Id);
            p.Add("p_company_id", dto.CompanyId);
            p.Add("p_level_name", dto.LevelName);
            p.Add("p_sort_order", dto.SortOrder);
            p.Add("p_is_required", dto.IsRequired ? 1 : 0);
            p.Add("p_is_enabled", dto.IsEnabled ? 1 : 0);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Catalog_HierarchyLevel_Save", p, commandType: CommandType.StoredProcedure);
            return (p.Get<int?>("p_new_id") ?? 0, p.Get<string>("p_error"));
        }

        public async Task<IEnumerable<HierarchyLevelDto>> GetHierarchyLevelsAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<HierarchyLevelDto>("sp_Catalog_HierarchyLevel_GetAll",
                new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> DeleteHierarchyLevelAsync(int id, int companyId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Catalog_HierarchyLevel_Delete", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        // ── Hierarchy Nodes ───────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveHierarchyNodeAsync(HierarchyNodeDto dto, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", dto.Id);
            p.Add("p_company_id", dto.CompanyId);
            p.Add("p_level_id", dto.LevelId);
            p.Add("p_parent_id", dto.ParentId ?? 0);
            p.Add("p_node_name", dto.NodeName);
            p.Add("p_slug", dto.Slug);
            p.Add("p_description", dto.Description);
            p.Add("p_image_url", dto.ImageUrl);
            p.Add("p_is_active", dto.IsActive ? 1 : 0);
            p.Add("p_sort_order", dto.SortOrder);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Catalog_HierarchyNode_Save", p, commandType: CommandType.StoredProcedure);
            return (p.Get<int?>("p_new_id") ?? 0, p.Get<string>("p_error"));
        }

        public async Task<IEnumerable<HierarchyNodeDto>> GetHierarchyNodesByLevelAsync(int companyId, int levelId, int parentId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<HierarchyNodeDto>("sp_Catalog_HierarchyNode_GetByLevel",
                new { p_company_id = companyId, p_level_id = levelId, p_parent_id = parentId },
                commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<HierarchyNodeDto>> GetAllHierarchyNodesAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<HierarchyNodeDto>("sp_Catalog_HierarchyNode_GetAll",
                new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> DeleteHierarchyNodeAsync(int id, int companyId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Catalog_HierarchyNode_Delete", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        // ── Products ─────────────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveProductAsync(ProductDto dto, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", dto.Id);
            p.Add("p_company_id", dto.CompanyId);
            p.Add("p_sku", dto.Sku);
            p.Add("p_product_name", dto.ProductName);
            p.Add("p_description", dto.Description);
            p.Add("p_small_description", dto.SmallDescription);
            p.Add("p_mrp", dto.Mrp);
            p.Add("p_selling_price", dto.SellingPrice);
            p.Add("p_status", dto.Status ?? "Active");
            p.Add("p_meta_title", dto.MetaTitle);
            p.Add("p_meta_description", dto.MetaDescription);
            p.Add("p_slug", dto.Slug);
            
            // Inventory Settings
            p.Add("p_track_inventory", dto.TrackInventory ? 1 : 0);
            p.Add("p_low_stock_alerts", dto.LowStockAlerts ? 1 : 0);
            p.Add("p_low_stock_threshold", dto.LowStockThreshold);
            p.Add("p_allow_negative_stock", dto.AllowNegativeStock ? 1 : 0);
            p.Add("p_multi_warehouse", dto.MultiWarehouse ? 1 : 0);
            p.Add("p_stock_reservation", dto.StockReservation ? 1 : 0);
            p.Add("p_batch_tracking", dto.BatchTracking ? 1 : 0);
            p.Add("p_serial_tracking", dto.SerialTracking ? 1 : 0);

            // Tax & Compliance Settings
            p.Add("p_hsn_sac_code", dto.HsnSacCode ?? dto.HsnCode ?? "");
            p.Add("p_gst_rate", dto.GstRate > 0 ? dto.GstRate : (dto.TaxRate > 0 ? dto.TaxRate : 18.00m));
            p.Add("p_is_tax_inclusive", dto.IsTaxInclusive ? 1 : 0);

            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Catalog_Product_Save", p, commandType: CommandType.StoredProcedure);
            return (p.Get<int?>("p_new_id") ?? 0, p.Get<string>("p_error"));
        }

        public async Task<ProductDto> GetProductBySkuAsync(int companyId, string sku)
        {
            using var conn = CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<ProductDto>(
                "SELECT * FROM products WHERE company_id = @companyId AND sku = @sku LIMIT 1",
                new { companyId, sku });
        }

        public async Task<(IEnumerable<ProductDto> Items, int TotalCount)> GetAllProductsAsync(int companyId, string search, string status, int nodeId, int page, int pageSize)
        {
            using var conn = CreateConnection();
            var parameters = new { p_company_id = companyId, p_search = search ?? "", p_status = status ?? "", p_node_id = nodeId, p_page = page, p_page_size = pageSize };
            using var multi = await conn.QueryMultipleAsync("sp_Catalog_Product_GetAll", parameters, commandType: CommandType.StoredProcedure);
            int totalCount = await multi.ReadSingleOrDefaultAsync<int>();
            var items = await multi.ReadAsync<ProductDto>();
            return (items, totalCount);
        }

        public async Task<ProductDetailDto> GetProductByIdAsync(int companyId, int productId)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Catalog_Product_GetById",
                new { p_company_id = companyId, p_id = productId }, commandType: CommandType.StoredProcedure);
            var detail = new ProductDetailDto();
            detail.Product = await multi.ReadSingleOrDefaultAsync<ProductDto>();
            if (detail.Product != null)
            {
                detail.HierarchyMappings = (await multi.ReadAsync<ProductHierarchyMappingDto>()).ToList();
                detail.Images = (await multi.ReadAsync<ProductImageDto>()).ToList();
                detail.Documents = (await multi.ReadAsync<ProductDocumentDto>()).ToList();
                detail.Variants = (await multi.ReadAsync<ProductVariantDto>()).ToList();
            }
            return detail;
        }

        public async Task<string> UpdateProductStatusAsync(int id, int companyId, string status, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_status", status);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Catalog_Product_UpdateStatus", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        // ── Product Relations ─────────────────────────────────────────────────

        public async Task SaveProductHierarchyMappingsAsync(int productId, List<int> nodeIds, int companyId)
        {
            using var conn = CreateConnection();
            // Delete existing then re-insert
            await conn.ExecuteAsync("DELETE FROM product_hierarchy_mapping WHERE product_id = @productId", new { productId });
            if (nodeIds == null || nodeIds.Count == 0) return;

            // Get node level info for each nodeId
            var nodes = (await conn.QueryAsync<dynamic>(
                "SELECT n.id, n.level_id FROM product_hierarchy_nodes n WHERE n.id IN @nodeIds AND n.company_id = @companyId",
                new { nodeIds, companyId })).ToList();

            foreach (var node in nodes)
            {
                await conn.ExecuteAsync(
                    "INSERT IGNORE INTO product_hierarchy_mapping (product_id, node_id, level_id) VALUES (@productId, @nodeId, @levelId)",
                    new { productId, nodeId = node.id, levelId = node.level_id });
            }
        }

        public async Task SaveProductImagesAsync(int productId, List<ProductImageDto> images)
        {
            using var conn = CreateConnection();
            await conn.ExecuteAsync("DELETE FROM product_images WHERE product_id = @productId", new { productId });
            if (images == null || images.Count == 0) return;
            int sortOrder = 0;
            foreach (var img in images)
            {
                await conn.ExecuteAsync(
                    "INSERT INTO product_images (product_id, image_url, alt_text, is_primary, sort_order) VALUES (@productId, @imageUrl, @altText, @isPrimary, @sortOrder)",
                    new { productId, imageUrl = img.ImageUrl, altText = img.AltText, isPrimary = img.IsPrimary ? 1 : 0, sortOrder = sortOrder++ });
            }
        }

        public async Task SaveProductDocumentsAsync(int productId, List<ProductDocumentDto> documents)
        {
            using var conn = CreateConnection();
            await conn.ExecuteAsync("DELETE FROM product_documents WHERE product_id = @productId", new { productId });
            if (documents == null || documents.Count == 0) return;
            int sortOrder = 0;
            foreach (var doc in documents)
            {
                await conn.ExecuteAsync(
                    "INSERT INTO product_documents (product_id, document_name, document_url, document_type, sort_order) VALUES (@productId, @documentName, @documentUrl, @documentType, @sortOrder)",
                    new { productId, documentName = doc.DocumentName, documentUrl = doc.DocumentUrl, documentType = doc.DocumentType, sortOrder = sortOrder++ });
            }
        }

        public async Task SaveProductVariantsAsync(int productId, List<ProductVariantDto> variants)
        {
            using var conn = CreateConnection();
            await conn.ExecuteAsync("DELETE FROM product_variants WHERE product_id = @productId", new { productId });
            if (variants == null || variants.Count == 0) return;
            int sortOrder = 0;
            foreach (var v in variants)
            {
                await conn.ExecuteAsync(
                    "INSERT INTO product_variants (product_id, variant_sku, attribute_name, attribute_value, price, stock_quantity, is_active, sort_order) VALUES (@productId, @variantSku, @attributeName, @attributeValue, @price, @stockQuantity, @isActive, @sortOrder)",
                    new { productId, variantSku = v.VariantSku, attributeName = v.AttributeName, attributeValue = v.AttributeValue, price = v.Price, stockQuantity = v.StockQuantity, isActive = v.IsActive ? 1 : 0, sortOrder = sortOrder++ });
            }
        }

        // ── Dashboard ─────────────────────────────────────────────────────────

        public async Task<CatalogDashboardMetricsDto> GetDashboardMetricsAsync(int companyId)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Catalog_Dashboard_GetMetrics",
                new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
            var metrics = await multi.ReadSingleOrDefaultAsync<CatalogDashboardMetricsDto>() ?? new CatalogDashboardMetricsDto();
            metrics.StatusDistribution = (await multi.ReadAsync<ChartDataDto>()).ToList();
            metrics.ByHierarchy = (await multi.ReadAsync<ChartDataDto>()).ToList();
            return metrics;
        }
    }
}
