using System;

namespace CRMCommerce.MODEL.DTOs.Cms
{
    // 1. Homepage Management
    public class HomepageSectionDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string SectionType { get; set; } = string.Empty;
        public bool IsEnabled { get; set; }
        public int SortOrder { get; set; }
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string? Content { get; set; }
        public string? BackgroundImage { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class SaveHomepageSectionDto
    {
        public string SectionType { get; set; } = string.Empty;
        public bool IsEnabled { get; set; }
        public int SortOrder { get; set; }
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string? Content { get; set; }
        public string? BackgroundImage { get; set; }
    }

    // 2. Banner Management
    public class BannerDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string BannerType { get; set; } = string.Empty;
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public string? ButtonText { get; set; }
        public string? ButtonUrl { get; set; }
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
        public bool ShowOnHomepage { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class SaveBannerDto
    {
        public string BannerType { get; set; } = string.Empty;
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public string? ButtonText { get; set; }
        public string? ButtonUrl { get; set; }
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
        public bool ShowOnHomepage { get; set; }
    }

    // 2.1 Featured Management
    public class FeaturedProductDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int ProductId { get; set; }
        public int SortOrder { get; set; }
        public bool Status { get; set; }
        public string? ProductName { get; set; }
        public string? Sku { get; set; }
        public string? Slug { get; set; }
        public decimal Mrp { get; set; }
        public decimal SellingPrice { get; set; }
        public string? PrimaryImageUrl { get; set; }
    }

    public class SaveFeaturedProductDto
    {
        public int ProductId { get; set; }
        public int SortOrder { get; set; }
        public bool Status { get; set; }
    }

    public class FeaturedCategoryDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int CategoryId { get; set; }
        public int SortOrder { get; set; }
        public bool Status { get; set; }
        public string? CategoryName { get; set; }
        public string? Slug { get; set; }
    }

    public class ProductCollectionDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string Title { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
        public bool ShowOnHomepage { get; set; } = true;
        public bool ShowOnProductList { get; set; }
        public bool ShowOnProductDetails { get; set; }
        public string? TargetCategoryIds { get; set; }
        public string? TargetProductIds { get; set; }
    }

    public class SaveProductCollectionDto
    {
        public string Title { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
        public bool ShowOnHomepage { get; set; } = true;
        public bool ShowOnProductList { get; set; }
        public bool ShowOnProductDetails { get; set; }
        public string? TargetCategoryIds { get; set; }
        public string? TargetProductIds { get; set; }
    }

    public class CollectionProductDto
    {
        public int CollectionId { get; set; }
        public int ProductId { get; set; }
        public int SortOrder { get; set; }
        public string? ProductName { get; set; }
        public string? Sku { get; set; }
        public string? Slug { get; set; }
        public decimal Mrp { get; set; }
        public decimal SellingPrice { get; set; }
        public string? PrimaryImageUrl { get; set; }
    }

    public class SaveCollectionProductDto
    {
        public int ProductId { get; set; }
        public int SortOrder { get; set; }
    }

    public class SaveFeaturedCategoryDto
    {
        public int CategoryId { get; set; }
        public int SortOrder { get; set; }
        public bool Status { get; set; }
    }

    // 3. Static Pages
    public class PageDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Content { get; set; }
        public string? MetaTitle { get; set; }
        public string? MetaDescription { get; set; }
        public bool IsActive { get; set; }
        public bool ShowInHeader { get; set; }
        public int HeaderOrder { get; set; }
        public bool ShowInFooter { get; set; } = true;
        public string FooterSection { get; set; } = "col4";
        public int SortOrder { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class SavePageDto
    {
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? Content { get; set; }
        public string? MetaTitle { get; set; }
        public string? MetaDescription { get; set; }
        public bool IsActive { get; set; } = true;
        public bool ShowInHeader { get; set; }
        public int HeaderOrder { get; set; }
        public bool ShowInFooter { get; set; } = true;
        public string FooterSection { get; set; } = "col4";
        public int SortOrder { get; set; }
    }

    // 4. Blog Management
    public class BlogCategoryDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CategoryName { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class SaveBlogCategoryDto
    {
        public string CategoryName { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class BlogPostDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int? CategoryId { get; set; }
        public string? CategoryName { get; set; } // From JOIN
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? ShortDescription { get; set; }
        public string? Content { get; set; }
        public string? FeatureImageUrl { get; set; }
        public string? Tags { get; set; }
        public string? MetaTitle { get; set; }
        public string? MetaDescription { get; set; }
        public DateTime? PublishedDate { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class SaveBlogPostDto
    {
        public int? CategoryId { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string? ShortDescription { get; set; }
        public string? Content { get; set; }
        public string? FeatureImageUrl { get; set; }
        public string? Tags { get; set; }
        public string? MetaTitle { get; set; }
        public string? MetaDescription { get; set; }
        public DateTime? PublishedDate { get; set; }
        public bool IsActive { get; set; }
    }

    // 5. Testimonials
    public class TestimonialDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CustomerName { get; set; } = string.Empty;
        public string? Designation { get; set; }
        public string? CompanyName { get; set; }
        public string? PhotoUrl { get; set; }
        public string TestimonialText { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
    }

    public class SaveTestimonialDto
    {
        public string CustomerName { get; set; } = string.Empty;
        public string? Designation { get; set; }
        public string? CompanyName { get; set; }
        public string? PhotoUrl { get; set; }
        public string TestimonialText { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
    }

    // 6. FAQs
    public class FaqDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string? Category { get; set; }
        public string Question { get; set; } = string.Empty;
        public string Answer { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
    }

    public class SaveFaqDto
    {
        public string? Category { get; set; }
        public string Question { get; set; } = string.Empty;
        public string Answer { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
    }

    // 7. Media Library
    public class MediaLibraryDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string FileName { get; set; } = string.Empty;
        public string FileUrl { get; set; } = string.Empty;
        public string FileType { get; set; } = string.Empty;
        public string? FolderName { get; set; }
        public long? SizeBytes { get; set; }
        public DateTime UploadedAt { get; set; }
    }
}
