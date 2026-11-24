namespace CRMCommerce.MODEL.DTOs.CRMConfig;

public class CRMConfigDto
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

public class SaveCRMConfigDto
{
    public bool LeadImport { get; set; }
    public bool LeadExport { get; set; }
    public bool LeadAssignment { get; set; }
    public bool LeadReminder { get; set; }
    public bool ActivityLog { get; set; }
}
