namespace CRMCommerce.MODEL.DTOs.Module;

public class CompanyModuleDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public bool CrmEnabled { get; set; }
    public bool CommerceEnabled { get; set; }
    public bool StaticWebsiteEnabled { get; set; }
    public bool SaEnquiryEnabled { get; set; }
    public bool SaCustomerLoginEnabled { get; set; }
    public bool SaDealerLoginEnabled { get; set; }
    public bool BillingEnabled { get; set; }
    public bool FieldSalesEnabled { get; set; } = true;
    public bool InventoryEnabled { get; set; } = true;
    public DateTime UpdatedAt { get; set; }
}

public class SaveCompanyModuleDto
{
    public bool CrmEnabled { get; set; }
    public bool CommerceEnabled { get; set; }
    public bool StaticWebsiteEnabled { get; set; }
    public bool SaEnquiryEnabled { get; set; }
    public bool SaCustomerLoginEnabled { get; set; }
    public bool SaDealerLoginEnabled { get; set; }
    public bool BillingEnabled { get; set; }
    public bool FieldSalesEnabled { get; set; } = true;
    public bool InventoryEnabled { get; set; } = true;
}
