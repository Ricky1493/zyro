namespace CRMCommerce.MODEL.DTOs.Subscription;

public class PlanDto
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
}

public class SavePlanDto
{
    public int Id { get; set; }
    public string PlanName { get; set; } = string.Empty;
    public string PlanType { get; set; } = "business";
    public decimal MonthlyPrice { get; set; }
    public decimal YearlyPrice { get; set; }
    public int UserLimit { get; set; }
    public int StorageLimitGb { get; set; }
    public bool IsActive { get; set; } = true;
}

public class CompanySubscriptionDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public int PlanId { get; set; }
    public string BillingCycle { get; set; } = "monthly";
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Status { get; set; } = "active";
    public string? PlanName { get; set; }
    public string? PlanType { get; set; }
    public decimal MonthlyPrice { get; set; }
    public decimal YearlyPrice { get; set; }
    public int UserLimit { get; set; }
    public int StorageLimitGb { get; set; }
}

public class AssignPlanDto
{
    public int PlanId { get; set; }
    public string BillingCycle { get; set; } = "monthly";
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
}

public class RenewPlanDto
{
    public int SubscriptionId { get; set; }
    public DateTime NewEndDate { get; set; }
}
