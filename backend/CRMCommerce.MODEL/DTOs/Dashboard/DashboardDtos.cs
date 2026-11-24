namespace CRMCommerce.MODEL.DTOs.Dashboard;

public class DashboardStatsDto
{
    public int TotalCompanies { get; set; }
    public int ActiveCompanies { get; set; }
    public int InactiveCompanies { get; set; }
    public int SuspendedCompanies { get; set; }
    public int TotalEmployees { get; set; }
    public int TotalLeads { get; set; }
    public int TotalOrders { get; set; }
}

public class ChartDataPointDto
{
    public string Label { get; set; } = string.Empty;
    public int Value { get; set; }
}

public class DashboardChartsDto
{
    public List<ChartDataPointDto> CompanyGrowth { get; set; } = [];
    public List<ChartDataPointDto> MonthlyLeads { get; set; } = [];
    public List<ChartDataPointDto> MonthlyOrders { get; set; } = [];
}
