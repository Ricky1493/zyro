namespace CRMCommerce.MODEL.DTOs.Company;

public class CompanyDto
{
    public int Id { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string CompanyCode { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Gstin { get; set; }
    public string? LogoUrl { get; set; }
    public string ThemeColor { get; set; } = "#1976d2";
    public string? WebsiteUrl { get; set; }
    public string Status { get; set; } = "active";
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
    // Joined
    public string? PlanName { get; set; }
    public DateTime? SubscriptionEndDate { get; set; }
    public bool CrmEnabled { get; set; }
    public bool CommerceEnabled { get; set; }
    public bool StaticWebsiteEnabled { get; set; }
}

public class CompanyListResponseDto
{
    public List<CompanyDto> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
}

public class CreateCompanyDto
{
    public int Id { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string CompanyCode { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public string? Address { get; set; }
    public string? Gstin { get; set; }
    public string? LogoUrl { get; set; }
    public string ThemeColor { get; set; } = "#1976d2";
    public string? WebsiteUrl { get; set; }
    public string Status { get; set; } = "active";
}

public class SetCompanyStatusDto
{
    public string Status { get; set; } = string.Empty;
}
