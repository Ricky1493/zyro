#nullable disable

using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    // ── Hierarchy Level ──────────────────────────────────────────────────────
    public class HierarchyLevelDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string LevelName { get; set; }
        public int SortOrder { get; set; }
        public bool IsRequired { get; set; }
        public bool IsEnabled { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    // ── Hierarchy Node ───────────────────────────────────────────────────────
    public class HierarchyNodeDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int LevelId { get; set; }
        public int? ParentId { get; set; }
        public string NodeName { get; set; }
        public string Slug { get; set; }
        public string Description { get; set; }
        public string ImageUrl { get; set; }
        public bool IsActive { get; set; }
        public int SortOrder { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        // Computed
        public string LevelName { get; set; }
        public int LevelSortOrder { get; set; }
        public string ParentNodeName { get; set; }
    }

    // ── Product Core ─────────────────────────────────────────────────────────
    public class ProductDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string Sku { get; set; }
        public string ProductName { get; set; }
        public string Description { get; set; }
        public string SmallDescription { get; set; }
        public decimal? Mrp { get; set; }
        public decimal? SellingPrice { get; set; }
        public string Status { get; set; }
        public string MetaTitle { get; set; }
        public string MetaDescription { get; set; }
        public string Slug { get; set; }
        
        // Tax & Compliance Settings
        public string HsnSacCode { get; set; }
        public string HsnCode { get => HsnSacCode; set => HsnSacCode = value; }
        public decimal GstRate { get; set; } = 18.00m;
        public decimal TaxRate { get => GstRate; set => GstRate = value; }
        public bool IsTaxInclusive { get; set; } = false;

        // Inventory Settings
        public bool TrackInventory { get; set; }
        public bool LowStockAlerts { get; set; }
        public int LowStockThreshold { get; set; }
        public bool AllowNegativeStock { get; set; }
        public bool MultiWarehouse { get; set; }
        public bool StockReservation { get; set; }
        public bool BatchTracking { get; set; }
        public bool SerialTracking { get; set; }

        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? UpdatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }
        // Computed (from SP join)
        public string HierarchyPath { get; set; }
        public string PrimaryImageUrl { get; set; }
    }

    // ── Product Image ─────────────────────────────────────────────────────────
    public class ProductImageDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string ImageUrl { get; set; }
        public string AltText { get; set; }
        public bool IsPrimary { get; set; }
        public int SortOrder { get; set; }
    }

    // ── Product Document ──────────────────────────────────────────────────────
    public class ProductDocumentDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string DocumentName { get; set; }
        public string DocumentUrl { get; set; }
        public string DocumentType { get; set; }
        public int SortOrder { get; set; }
    }

    // ── Product Variant ───────────────────────────────────────────────────────
    public class ProductVariantDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public string AttributeName { get; set; }
        public string AttributeValue { get; set; }
        public string VariantSku { get; set; }
        public decimal Price { get; set; }
        public int StockQuantity { get; set; }
        public bool IsActive { get; set; }
        public int SortOrder { get; set; }
    }

    // ── Product Hierarchy Mapping ─────────────────────────────────────────────
    public class ProductHierarchyMappingDto
    {
        public int Id { get; set; }
        public int ProductId { get; set; }
        public int NodeId { get; set; }
        public int LevelId { get; set; }
        // Computed
        public string NodeName { get; set; }
        public string NodeSlug { get; set; }
        public string LevelName { get; set; }
        public int LevelSortOrder { get; set; }
    }

    // ── Product Detail (full) ────────────────────────────────────────────────
    public class ProductDetailDto
    {
        public ProductDto Product { get; set; }
        public List<ProductHierarchyMappingDto> HierarchyMappings { get; set; } = new();
        public List<ProductImageDto> Images { get; set; } = new();
        public List<ProductDocumentDto> Documents { get; set; } = new();
        public List<ProductVariantDto> Variants { get; set; } = new();
    }

    // ── Product Save Request ─────────────────────────────────────────────────
    public class ProductSaveRequestDto
    {
        public ProductDto Product { get; set; }
        public List<int> HierarchyNodeIds { get; set; } = new();
        public List<ProductImageDto> Images { get; set; } = new();
        public List<ProductDocumentDto> Documents { get; set; } = new();
        public List<ProductVariantDto> Variants { get; set; } = new();
    }

    // ── Catalog Dashboard ────────────────────────────────────────────────────
    public class CatalogDashboardMetricsDto
    {
        public long TotalProducts { get; set; }
        public decimal ActiveProducts { get; set; }
        public decimal InactiveProducts { get; set; }
        public decimal DraftProducts { get; set; }
        public List<ChartDataDto> StatusDistribution { get; set; } = new();
        public List<ChartDataDto> ByHierarchy { get; set; } = new();
    }

    // ── Bulk Import Result ───────────────────────────────────────────────────
    public class ProductBulkImportResultDto
    {
        public int TotalRows { get; set; }
        public int ImportedCount { get; set; }
        public int UpdatedCount { get; set; }
        public int FailedCount { get; set; }
        public List<string> Messages { get; set; } = new List<string>();
        public List<string> Errors { get; set; } = new List<string>();
    }
}
