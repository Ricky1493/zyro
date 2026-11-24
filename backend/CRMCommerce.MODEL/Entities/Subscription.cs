namespace CRMCommerce.MODEL.Entities;

public class SubscriptionPlan
{
    public int Id { get; set; }
    public string PlanName { get; set; } = string.Empty;
    public string PlanType { get; set; } = "business";
    public decimal MonthlyPrice { get; set; }
    public decimal YearlyPrice { get; set; }
    public int UserLimit { get; set; }
    public int StorageLimitGb { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CompanySubscription
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public int PlanId { get; set; }
    public string BillingCycle { get; set; } = "monthly";
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Status { get; set; } = "active";
    public DateTime CreatedAt { get; set; }
    // Joined
    public string? PlanName { get; set; }
    public string? PlanType { get; set; }
    public decimal MonthlyPrice { get; set; }
    public decimal YearlyPrice { get; set; }
    public int UserLimit { get; set; }
    public int StorageLimitGb { get; set; }
}
