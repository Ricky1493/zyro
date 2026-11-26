using System.Data;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Module;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs.ProductHierarchy;
using CRMCommerce.MODEL.DTOs.CRMConfig;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Branding;
using CRMCommerce.MODEL.DTOs.Reports;

namespace CRMCommerce.DAL.Repositories;

// ── Module Repository ──────────────────────────────────────────────
public class ModuleRepository : IModuleRepository
{
    private readonly string _cs;
    public ModuleRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<CompanyModuleDto?> GetByCompanyIdAsync(int companyId)
    {
        using var c = Conn();
        return await c.QueryFirstOrDefaultAsync<CompanyModuleDto>(
            "sp_GetCompanyModules", new { p_company_id = companyId },
            commandType: CommandType.StoredProcedure);
    }

    public async Task SaveAsync(int companyId, SaveCompanyModuleDto dto)
    {
        using var c = Conn();
        await c.ExecuteAsync("sp_SaveCompanyModules",
            new { 
                p_company_id = companyId, 
                p_crm_enabled = dto.CrmEnabled, 
                p_commerce_enabled = dto.CommerceEnabled,
                p_static_website_enabled = dto.StaticWebsiteEnabled,
                p_sa_enquiry_enabled = dto.SaEnquiryEnabled,
                p_sa_customer_login_enabled = dto.SaCustomerLoginEnabled,
                p_sa_dealer_login_enabled = dto.SaDealerLoginEnabled,
                p_billing_enabled = dto.BillingEnabled,
                p_field_sales_enabled = dto.FieldSalesEnabled,
                p_inventory_enabled = dto.InventoryEnabled
            },
            commandType: CommandType.StoredProcedure);
    }
}

// ── Subscription Repository ────────────────────────────────────────
public class SubscriptionRepository : ISubscriptionRepository
{
    private readonly string _cs;
    public SubscriptionRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<List<PlanDto>> GetAllPlansAsync()
    {
        using var c = Conn();
        return (await c.QueryAsync<PlanDto>("sp_GetAllPlans", commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<PlanDto?> GetPlanByIdAsync(int id)
    {
        using var c = Conn();
        return await c.QueryFirstOrDefaultAsync<PlanDto>("sp_GetPlanById", new { p_id = id },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<int> SavePlanAsync(SavePlanDto dto)
    {
        using var c = Conn();
        var result = await c.QueryFirstOrDefaultAsync("sp_SavePlan",
            new { p_id = dto.Id, p_plan_name = dto.PlanName, p_plan_type = dto.PlanType,
                  p_monthly_price = dto.MonthlyPrice, p_yearly_price = dto.YearlyPrice,
                  p_user_limit = dto.UserLimit, p_storage_limit_gb = dto.StorageLimitGb,
                  p_is_active = dto.IsActive },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }

    public async Task<CompanySubscriptionDto?> GetCompanySubscriptionAsync(int companyId)
    {
        using var c = Conn();
        return await c.QueryFirstOrDefaultAsync<CompanySubscriptionDto>("sp_GetCompanySubscription",
            new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task<int> AssignPlanAsync(int companyId, AssignPlanDto dto)
    {
        using var c = Conn();
        var result = await c.QueryFirstOrDefaultAsync("sp_AssignPlan",
            new { p_company_id = companyId, p_plan_id = dto.PlanId, p_billing_cycle = dto.BillingCycle,
                  p_start_date = dto.StartDate, p_end_date = dto.EndDate },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }

    public async Task RenewPlanAsync(RenewPlanDto dto)
    {
        using var c = Conn();
        await c.ExecuteAsync("sp_RenewPlan",
            new { p_subscription_id = dto.SubscriptionId, p_new_end_date = dto.NewEndDate },
            commandType: CommandType.StoredProcedure);
    }
}

// ── Product Hierarchy Repository ────────────────────────────────────
public class ProductHierarchyRepository : IProductHierarchyRepository
{
    private readonly string _cs;
    public ProductHierarchyRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<List<ProductHierarchyDto>> GetByCompanyIdAsync(int companyId)
    {
        using var c = Conn();
        return (await c.QueryAsync<ProductHierarchyDto>("sp_GetProductHierarchy",
            new { p_company_id = companyId }, commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<int> SaveLevelAsync(int companyId, SaveHierarchyLevelDto dto)
    {
        using var c = Conn();
        var result = await c.QueryFirstOrDefaultAsync("sp_SaveProductHierarchyLevel",
            new { p_id = dto.Id, p_company_id = companyId, p_level_no = dto.LevelNo,
                  p_level_name = dto.LevelName, p_is_required = dto.IsRequired, p_is_active = dto.IsActive },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }

    public async Task DeleteLevelAsync(int id, int companyId)
    {
        using var c = Conn();
        await c.ExecuteAsync("sp_DeleteHierarchyLevel",
            new { p_id = id, p_company_id = companyId },
            commandType: CommandType.StoredProcedure);
    }
}

// ── CRM Config Repository ───────────────────────────────────────────
public class CRMConfigRepository : ICRMConfigRepository
{
    private readonly string _cs;
    public CRMConfigRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<CRMConfigDto?> GetByCompanyIdAsync(int companyId)
    {
        using var c = Conn();
        return await c.QueryFirstOrDefaultAsync<CRMConfigDto>("sp_GetCRMConfig",
            new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task SaveAsync(int companyId, SaveCRMConfigDto dto)
    {
        using var c = Conn();
        await c.ExecuteAsync("sp_SaveCRMConfig",
            new { p_company_id = companyId, p_lead_import = dto.LeadImport, p_lead_export = dto.LeadExport,
                  p_lead_assignment = dto.LeadAssignment, p_lead_reminder = dto.LeadReminder,
                  p_activity_log = dto.ActivityLog },
            commandType: CommandType.StoredProcedure);
    }
}

// ── Commerce Config Repository ──────────────────────────────────────
public class CommerceConfigRepository : ICommerceConfigRepository
{
    private readonly string _cs;
    public CommerceConfigRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<CommerceConfigDto?> GetByCompanyIdAsync(int companyId)
    {
        using var c = Conn();
        return await c.QueryFirstOrDefaultAsync<CommerceConfigDto>("sp_GetCommerceConfig",
            new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task SaveAsync(int companyId, SaveCommerceConfigDto dto)
    {
        using var c = Conn();
        var p = new DynamicParameters();
        p.Add("p_company_id", companyId);
        foreach (var prop in dto.GetType().GetProperties())
        {
            var name = "p_" + System.Text.RegularExpressions.Regex.Replace(prop.Name, "([a-z])([A-Z])", "$1_$2").ToLower();
            p.Add(name, prop.GetValue(dto));
        }
        await c.ExecuteAsync("sp_SaveCommerceConfig", p, commandType: CommandType.StoredProcedure);
    }
}

// ── Branding Repository ────────────────────────────────────────────
public class BrandingRepository : IBrandingRepository
{
    private readonly string _cs;
    public BrandingRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<CompanyBrandingDto?> GetByCompanyIdAsync(int companyId)
    {
        using var c = Conn();
        return await c.QueryFirstOrDefaultAsync<CompanyBrandingDto>("sp_GetCompanyBranding",
            new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task SaveAsync(int companyId, SaveBrandingDto dto)
    {
        using var c = Conn();
        var p = new DynamicParameters();
        p.Add("p_company_id", companyId);
        foreach (var prop in dto.GetType().GetProperties())
        {
            var name = "p_" + System.Text.RegularExpressions.Regex.Replace(prop.Name, "([a-z])([A-Z])", "$1_$2").ToLower();
            p.Add(name, prop.GetValue(dto));
        }
        await c.ExecuteAsync("sp_SaveCompanyBranding", p, commandType: CommandType.StoredProcedure);
    }
}

// ── Reports Repository ────────────────────────────────────────────
public class ReportsRepository : IReportsRepository
{
    private readonly string _cs;
    public ReportsRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<List<CompanyReportDto>> GetCompanyReportAsync(DateTime? fromDate, DateTime? toDate)
    {
        using var c = Conn();
        return (await c.QueryAsync<CompanyReportDto>("sp_GetCompanyReport",
            new { p_from_date = fromDate?.ToString("yyyy-MM-dd"), p_to_date = toDate?.ToString("yyyy-MM-dd") },
            commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<List<SubscriptionReportDto>> GetSubscriptionReportAsync()
    {
        using var c = Conn();
        return (await c.QueryAsync<SubscriptionReportDto>("sp_GetSubscriptionReport",
            commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<List<UsageReportDto>> GetUsageReportAsync()
    {
        using var c = Conn();
        return (await c.QueryAsync<UsageReportDto>("sp_GetUsageReport",
            commandType: CommandType.StoredProcedure)).ToList();
    }
}
