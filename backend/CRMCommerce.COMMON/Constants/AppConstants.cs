namespace CRMCommerce.COMMON.Constants;

public static class AppConstants
{
    public const string SuperAdminRole   = "SuperAdmin";
    public const string CompanyAdminRole = "CompanyAdmin";
    public const string SalesExecutiveRole = "Sales Executive";
    public const string SalesManagerRole = "Sales Manager";
    public const string ProductManagerRole = "Product Manager";
    public const string InventoryManagerRole = "Inventory Manager";
    public const string OrderExecutiveRole = "Order Executive";
    public const string WebsiteManagerRole = "Website Manager";

    public const string AllCompanyRoles = "CompanyAdmin,Company Admin,Sales Executive,Sales Manager,Product Manager,Inventory Manager,Order Executive,Website Manager,SuperAdmin";

    public const string JwtIssuer = "ZyroCRM";
    public const string JwtAudience = "ZyroCRMClients";
    public const int AccessTokenExpiryMinutes = 15;
    public const int RefreshTokenExpiryDays = 7;
    public const string UploadsFolder = "wwwroot/uploads";
}
