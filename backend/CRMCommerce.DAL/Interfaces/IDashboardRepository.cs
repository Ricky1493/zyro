using CRMCommerce.MODEL.DTOs.Dashboard;

namespace CRMCommerce.DAL.Interfaces;

public interface IDashboardRepository
{
    Task<DashboardStatsDto> GetStatsAsync();
    Task<List<ChartDataPointDto>> GetCompanyGrowthAsync();
    Task<List<ChartDataPointDto>> GetMonthlyLeadsAsync();
    Task<List<ChartDataPointDto>> GetMonthlyOrdersAsync();
}
