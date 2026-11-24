using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Company;
using CRMCommerce.MODEL.DTOs.Dashboard;
using CRMCommerce.MODEL.DTOs.Module;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs.ProductHierarchy;
using CRMCommerce.MODEL.DTOs.CRMConfig;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Branding;
using CRMCommerce.MODEL.DTOs.Reports;

namespace CRMCommerce.BAL.Services;

// ── Dashboard ────────────────────────────────────────────────────────
public class DashboardService : IDashboardService
{
    private readonly IDashboardRepository _repo;
    public DashboardService(IDashboardRepository repo) => _repo = repo;

    public Task<DashboardStatsDto> GetStatsAsync() => _repo.GetStatsAsync();

    public async Task<DashboardChartsDto> GetChartsAsync()
    {
        var growth  = await _repo.GetCompanyGrowthAsync();
        var leads   = await _repo.GetMonthlyLeadsAsync();
        var orders  = await _repo.GetMonthlyOrdersAsync();
        return new DashboardChartsDto { CompanyGrowth = growth, MonthlyLeads = leads, MonthlyOrders = orders };
    }
}

// ── Company ──────────────────────────────────────────────────────────
public class CompanyService : ICompanyService
{
    private readonly ICompanyRepository _repo;
    public CompanyService(ICompanyRepository repo) => _repo = repo;

    public Task<(List<CompanyDto> Items, int TotalCount)> GetAllAsync(string? search, string? status, int page, int pageSize)
        => _repo.GetAllAsync(search, status, page, pageSize);

    public Task<CompanyDto?> GetByIdAsync(int id) => _repo.GetByIdAsync(id);
    public Task<int> SaveAsync(CreateCompanyDto dto) => _repo.SaveAsync(dto);
    public Task SetStatusAsync(int id, string status) => _repo.SetStatusAsync(id, status);

    public Task<CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto?> GetCompanyEmailSettingAsync(int companyId) => _repo.GetCompanyEmailSettingAsync(companyId);
    public Task<int> SaveCompanyEmailSettingAsync(CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto dto) => _repo.SaveCompanyEmailSettingAsync(dto);
}

// ── Module ───────────────────────────────────────────────────────────
public class ModuleService : IModuleService
{
    private readonly IModuleRepository _repo;
    public ModuleService(IModuleRepository repo) => _repo = repo;

    public Task<CompanyModuleDto?> GetByCompanyIdAsync(int companyId) => _repo.GetByCompanyIdAsync(companyId);
    public Task SaveAsync(int companyId, SaveCompanyModuleDto dto) => _repo.SaveAsync(companyId, dto);
}

// ── Subscription ─────────────────────────────────────────────────────
public class SubscriptionService : ISubscriptionService
{
    private readonly ISubscriptionRepository _repo;
    public SubscriptionService(ISubscriptionRepository repo) => _repo = repo;

    public Task<List<PlanDto>> GetAllPlansAsync() => _repo.GetAllPlansAsync();
    public Task<PlanDto?> GetPlanByIdAsync(int id) => _repo.GetPlanByIdAsync(id);
    public Task<int> SavePlanAsync(SavePlanDto dto) => _repo.SavePlanAsync(dto);
    public Task<CompanySubscriptionDto?> GetCompanySubscriptionAsync(int companyId) => _repo.GetCompanySubscriptionAsync(companyId);
    public Task<int> AssignPlanAsync(int companyId, AssignPlanDto dto) => _repo.AssignPlanAsync(companyId, dto);
    public Task RenewPlanAsync(RenewPlanDto dto) => _repo.RenewPlanAsync(dto);
}

// ── Product Hierarchy ────────────────────────────────────────────────
public class ProductHierarchyService : IProductHierarchyService
{
    private readonly IProductHierarchyRepository _repo;
    public ProductHierarchyService(IProductHierarchyRepository repo) => _repo = repo;

    public Task<List<ProductHierarchyDto>> GetByCompanyIdAsync(int companyId) => _repo.GetByCompanyIdAsync(companyId);
    public Task<int> SaveLevelAsync(int companyId, SaveHierarchyLevelDto dto) => _repo.SaveLevelAsync(companyId, dto);
    public Task DeleteLevelAsync(int id, int companyId) => _repo.DeleteLevelAsync(id, companyId);
}

// ── CRM Config ───────────────────────────────────────────────────────
public class CRMConfigService : ICRMConfigService
{
    private readonly ICRMConfigRepository _repo;
    public CRMConfigService(ICRMConfigRepository repo) => _repo = repo;

    public Task<CRMConfigDto?> GetByCompanyIdAsync(int companyId) => _repo.GetByCompanyIdAsync(companyId);
    public Task SaveAsync(int companyId, SaveCRMConfigDto dto) => _repo.SaveAsync(companyId, dto);
}

// ── Commerce Config ──────────────────────────────────────────────────
public class CommerceConfigService : ICommerceConfigService
{
    private readonly ICommerceConfigRepository _repo;
    public CommerceConfigService(ICommerceConfigRepository repo) => _repo = repo;

    public Task<CommerceConfigDto?> GetByCompanyIdAsync(int companyId) => _repo.GetByCompanyIdAsync(companyId);
    public Task SaveAsync(int companyId, SaveCommerceConfigDto dto) => _repo.SaveAsync(companyId, dto);
}

// ── Branding ─────────────────────────────────────────────────────────
public class BrandingService : IBrandingService
{
    private readonly IBrandingRepository _repo;
    public BrandingService(IBrandingRepository repo) => _repo = repo;

    public Task<CompanyBrandingDto?> GetByCompanyIdAsync(int companyId) => _repo.GetByCompanyIdAsync(companyId);
    public Task SaveAsync(int companyId, SaveBrandingDto dto) => _repo.SaveAsync(companyId, dto);
}

// ── Reports ──────────────────────────────────────────────────────────
public class ReportsService : IReportsService
{
    private readonly IReportsRepository _repo;
    public ReportsService(IReportsRepository repo) => _repo = repo;

    public Task<List<CompanyReportDto>> GetCompanyReportAsync(DateTime? fromDate, DateTime? toDate)
        => _repo.GetCompanyReportAsync(fromDate, toDate);

    public Task<List<SubscriptionReportDto>> GetSubscriptionReportAsync()
        => _repo.GetSubscriptionReportAsync();

    public Task<List<UsageReportDto>> GetUsageReportAsync()
        => _repo.GetUsageReportAsync();
}
