namespace CRMCommerce.MODEL.Entities;

public class CompanyModule
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public bool CrmEnabled { get; set; }
    public bool CommerceEnabled { get; set; }
    public bool StaticWebsiteEnabled { get; set; }
    public bool BillingEnabled { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class ProductHierarchyConfig
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public int LevelNo { get; set; }
    public string LevelName { get; set; } = string.Empty;
    public bool IsRequired { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CRMConfig
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public bool LeadImport { get; set; }
    public bool LeadExport { get; set; }
    public bool LeadAssignment { get; set; }
    public bool LeadReminder { get; set; }
    public bool ActivityLog { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CommerceConfig
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    // Catalog (removed)
    // Inventory
    public bool InvManagement { get; set; }
    public bool InvLowStockAlerts { get; set; }
    // Orders
    public bool OrdPartialDispatch { get; set; }
    public bool OrdMultipleDispatches { get; set; }
    public bool OrdMultipleTracking { get; set; }
    public bool OrdReturnManagement { get; set; }
    // Dealer
    public bool DlrDealerManagement { get; set; }
    public bool DlrDealerLogin { get; set; }
    public bool DlrDealerPricing { get; set; }
    public bool DlrBulkOrders { get; set; }
    // Field Sales
    public bool FsVisitManagement { get; set; }
    public bool FsGpsCheckin { get; set; }
    public bool FsOrderOnBehalf { get; set; }
    // Customer
    public bool CustCustomerLogin { get; set; }
    public bool CustGuestCheckout { get; set; }
    public bool CustWishlist { get; set; }
    public bool CustLoyaltyPoints { get; set; }
    // Payments
    public bool PayPaymentGateway { get; set; }
    public bool PayCod { get; set; }
    public bool PayPartialPayment { get; set; }
    // Website
    public bool WebBlogs { get; set; }
    public bool WebTestimonials { get; set; }
    public bool WebSeo { get; set; }
    public int WebsiteOrderingMode { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CompanyBranding
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public string? LogoUrl { get; set; }
    public string? FaviconUrl { get; set; }
    public string ThemeColor { get; set; } = "#1976d2";
    public string? WebsiteName { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string? ContactAddress { get; set; }
    public DateTime UpdatedAt { get; set; }
}
