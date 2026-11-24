namespace CRMCommerce.MODEL.DTOs.Reports;

public class CompanyReportDto
{
    public int Id { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string CompanyCode { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public string? PlanName { get; set; }
    public string? BillingCycle { get; set; }
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? SubStatus { get; set; }
    public bool CrmEnabled { get; set; }
    public bool CommerceEnabled { get; set; }
}

public class SubscriptionReportDto
{
    public string PlanName { get; set; } = string.Empty;
    public string PlanType { get; set; } = string.Empty;
    public int TotalSubscriptions { get; set; }
    public int ActiveCount { get; set; }
    public decimal TotalRevenue { get; set; }
}

public class UsageReportDto
{
    public int Id { get; set; }
    public string CompanyName { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public bool CrmEnabled { get; set; }
    public bool CommerceEnabled { get; set; }
    public string? PlanName { get; set; }
    public int UserLimit { get; set; }
    public int StorageLimitGb { get; set; }
    public DateTime? EndDate { get; set; }
    public int DaysRemaining { get; set; }
}
