using CRMCommerce.MODEL.DTOs.Company;
using CRMCommerce.MODEL.DTOs.Dashboard;
using CRMCommerce.MODEL.DTOs.Module;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs.ProductHierarchy;
using CRMCommerce.MODEL.DTOs.CRMConfig;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Branding;
using CRMCommerce.MODEL.DTOs.Reports;

namespace CRMCommerce.BAL.Interfaces;

public interface IDashboardService
{
    Task<DashboardStatsDto> GetStatsAsync();
    Task<DashboardChartsDto> GetChartsAsync();
}

public interface ICompanyService
{
    Task<(List<CompanyDto> Items, int TotalCount)> GetAllAsync(string? search, string? status, int page, int pageSize);
    Task<CompanyDto?> GetByIdAsync(int id);
    Task<int> SaveAsync(CreateCompanyDto dto);
    Task SetStatusAsync(int id, string status);

    // Email Settings
    Task<CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto?> GetCompanyEmailSettingAsync(int companyId);
    Task<int> SaveCompanyEmailSettingAsync(CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto dto);
}

public interface IModuleService
{
    Task<CompanyModuleDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveCompanyModuleDto dto);
}

public interface ISubscriptionService
{
    Task<List<PlanDto>> GetAllPlansAsync();
    Task<PlanDto?> GetPlanByIdAsync(int id);
    Task<int> SavePlanAsync(SavePlanDto dto);
    Task<CompanySubscriptionDto?> GetCompanySubscriptionAsync(int companyId);
    Task<int> AssignPlanAsync(int companyId, AssignPlanDto dto);
    Task RenewPlanAsync(RenewPlanDto dto);
}

public interface IProductHierarchyService
{
    Task<List<ProductHierarchyDto>> GetByCompanyIdAsync(int companyId);
    Task<int> SaveLevelAsync(int companyId, SaveHierarchyLevelDto dto);
    Task DeleteLevelAsync(int id, int companyId);
}

public interface ICRMConfigService
{
    Task<CRMConfigDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveCRMConfigDto dto);
}

public interface ICommerceConfigService
{
    Task<CommerceConfigDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveCommerceConfigDto dto);
}

public interface IBrandingService
{
    Task<CompanyBrandingDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveBrandingDto dto);
}

public interface IReportsService
{
    Task<List<CompanyReportDto>> GetCompanyReportAsync(DateTime? fromDate, DateTime? toDate);
    Task<List<SubscriptionReportDto>> GetSubscriptionReportAsync();
    Task<List<UsageReportDto>> GetUsageReportAsync();
}
