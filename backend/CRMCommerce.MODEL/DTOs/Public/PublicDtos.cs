using System.Collections.Generic;
using CRMCommerce.MODEL.DTOs;
using CRMCommerce.MODEL.DTOs.CommerceConfig;

namespace CRMCommerce.MODEL.DTOs.Public
{
    public class PublicCompanyConfigDto
    {
        public bool IsCommerceEnabled { get; set; } = true;
        public bool IsStaticWebsiteEnabled { get; set; } = true;
        public PublicBrandingDto Branding { get; set; } = new();
        public CommerceConfigDto Config { get; set; } = new();
        public List<SocialLinkDto> SocialLinks { get; set; } = new();
        public List<PublicHomepageSectionDto> HomepageSections { get; set; } = new();
        public List<PublicBannerDto> Banners { get; set; } = new();
        public List<PublicProductDto> FeaturedProducts { get; set; } = new();
        public List<PublicFeaturedCategoryDto> FeaturedCategories { get; set; } = new();
        public List<PublicProductCollectionDto> ProductCollections { get; set; } = new();
        public List<PaymentGatewayDto> PaymentGateways { get; set; } = new();
        public List<CRMCommerce.MODEL.DTOs.Cms.CmsMenuDto> Menus { get; set; } = new();
        public List<string> TrendingSearches { get; set; } = new();
    }

    public class CustomerSearchHistoryDto
    {
        public int Id { get; set; }
        public int CustomerId { get; set; }
        public string SearchTerm { get; set; } = string.Empty;
        public int SearchCount { get; set; }
        public System.DateTime UpdatedAt { get; set; }
    }

    public class SaveCustomerSearchRequestDto
    {
        public int CompanyId { get; set; }
        public int CustomerId { get; set; }
        public string SearchTerm { get; set; } = string.Empty;
    }

    public class SaveTrendingSearchesRequestDto
    {
        public int CompanyId { get; set; }
        public string Keywords { get; set; } = string.Empty;
    }

    public class PublicProductCollectionDto
    {
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public bool IsActive { get; set; }
        public bool ShowOnHomepage { get; set; }
        public bool ShowOnProductList { get; set; }
        public bool ShowOnProductDetails { get; set; }
        public string? TargetCategoryIds { get; set; }
        public string? TargetProductIds { get; set; }
        public List<PublicProductDto> Products { get; set; } = new();
    }

    public class PublicBannerDto
    {
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string ImageUrl { get; set; } = string.Empty;
        public string? ButtonText { get; set; }
        public string? ButtonUrl { get; set; }
        public int SortOrder { get; set; }
    }

    public class PublicFeaturedCategoryDto
    {
        public int Id { get; set; }
        public string NodeName { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
    }

    public class PublicBrandingDto
    {
        public int Id { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string CompanyCode { get; set; } = string.Empty;
        public string? LogoUrl { get; set; }
        public string? FaviconUrl { get; set; }
        public string? ThemeColor { get; set; }
        public string? PrimaryColor { get; set; }
        public string? SecondaryColor { get; set; }
        public string? HeaderStyle { get; set; }
        public string? FooterStyle { get; set; }
        public string? WebsiteName { get; set; }
        public string? ContactEmail { get; set; }
        public string? ContactPhone { get; set; }
        public string? ContactAddress { get; set; }
        public string? LoaderSubtitle { get; set; } = "Loading genuine parts & store catalog…";
        public string? LoaderBadge { get; set; } = "OEM Official";
        public bool ShowLoader { get; set; } = true;
    }

    public class SocialLinkDto
    {
        public string Platform { get; set; } = string.Empty;
        public string Url { get; set; } = string.Empty;
    }

    public class PublicHomepageSectionDto
    {
        public string SectionType { get; set; } = string.Empty;
        public int SortOrder { get; set; }
        public string? Title { get; set; }
        public string? Subtitle { get; set; }
        public string? Content { get; set; }
        public string? BackgroundImage { get; set; }
    }

    public class PublicProductDto
    {
        public int Id { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string Sku { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public decimal Mrp { get; set; }
        public decimal SellingPrice { get; set; }
        public string? SmallDescription { get; set; }
        public string? PrimaryImageUrl { get; set; }
        public string? Categories { get; set; }
        public string? NodeIds { get; set; }
    }

    public class PublicCatalogFiltersDto
    {
        public List<PublicFilterLevelDto> Levels { get; set; } = new();
        public List<PublicFilterNodeDto> Nodes { get; set; } = new();
    }

    public class PublicFilterLevelDto
    {
        public int Id { get; set; }
        public string LevelName { get; set; } = string.Empty;
        public int SortOrder { get; set; }
    }

    public class PublicFilterNodeDto
    {
        public int Id { get; set; }
        public int LevelId { get; set; }
        public int? ParentId { get; set; }
        public string NodeName { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public int SortOrder { get; set; }
    }

    public class PublicEnquiryDto
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Mobile { get; set; } = string.Empty;
        public string? CompanyName { get; set; }
        public string? City { get; set; }
        public string? Subject { get; set; }
        public string Message { get; set; } = string.Empty;
        public string Source { get; set; } = "Website Enquiry";
        public List<EnquiryProductItemDto> Products { get; set; } = new();
    }

    public class EnquiryProductItemDto
    {
        public int Id { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string? Sku { get; set; }
    }

    public class PublicCheckoutRequestDto
    {
        public string Remarks { get; set; } = string.Empty;
        public string? PaymentGateway { get; set; }
        public string? PaymentMode { get => PaymentGateway; set => PaymentGateway = value; }
        public int? CustomerId { get; set; }
        public string? CustomerName { get; set; }
        public string? Mobile { get; set; }
        public string? Email { get; set; }
        public List<PublicCheckoutItemDto> Items { get; set; } = new();
        public List<SaveOrderAddressDto> Addresses { get; set; } = new();
        public SaveOrderAddressDto? ShippingAddress { get; set; }
        public SaveOrderAddressDto? BillingAddress { get; set; }
        public int PointsRedeemed { get; set; } = 0;
    }

    public class PublicCheckoutItemDto
    {
        public int ProductId { get; set; }
        public string? ProductName { get; set; }
        public string? Sku { get; set; }
        public int Quantity { get; set; } = 1;
        public decimal Rate { get; set; }
        public decimal UnitPrice { get => Rate; set => Rate = value; }
    }

    public class InitiatePaymentRequestDto
    {
        public string? Gateway { get; set; } // "Razorpay" or "PhonePe"
        public string? RedirectUrl { get; set; }
    }

    public class VerifyPaymentDto
    {
        public string? Gateway { get; set; } // "Razorpay" or "PhonePe"
        public string? RazorpayPaymentId { get; set; }
        public string? RazorpayOrderId { get; set; }
        public string? RazorpaySignature { get; set; }
        public string? MerchantTransactionId { get; set; }
        public string? TransactionId { get; set; }
    }

    public class RazorpayVerifyDto : VerifyPaymentDto
    {
    }

    public class PhonePeWebhookPayloadDto
    {
        public string? Response { get; set; }
    }
}
