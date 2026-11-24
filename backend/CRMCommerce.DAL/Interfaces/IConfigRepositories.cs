using CRMCommerce.MODEL.DTOs.Module;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs.ProductHierarchy;
using CRMCommerce.MODEL.DTOs.CRMConfig;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Branding;
using CRMCommerce.MODEL.DTOs.Reports;

namespace CRMCommerce.DAL.Interfaces;

public interface IModuleRepository
{
    Task<CompanyModuleDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveCompanyModuleDto dto);
}

public interface ISubscriptionRepository
{
    Task<List<PlanDto>> GetAllPlansAsync();
    Task<PlanDto?> GetPlanByIdAsync(int id);
    Task<int> SavePlanAsync(SavePlanDto dto);
    Task<CompanySubscriptionDto?> GetCompanySubscriptionAsync(int companyId);
    Task<int> AssignPlanAsync(int companyId, AssignPlanDto dto);
    Task RenewPlanAsync(RenewPlanDto dto);
}

public interface IProductHierarchyRepository
{
    Task<List<ProductHierarchyDto>> GetByCompanyIdAsync(int companyId);
    Task<int> SaveLevelAsync(int companyId, SaveHierarchyLevelDto dto);
    Task DeleteLevelAsync(int id, int companyId);
}

public interface ICRMConfigRepository
{
    Task<CRMConfigDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveCRMConfigDto dto);
}

public interface ICommerceConfigRepository
{
    Task<CommerceConfigDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveCommerceConfigDto dto);
}

public interface IBrandingRepository
{
    Task<CompanyBrandingDto?> GetByCompanyIdAsync(int companyId);
    Task SaveAsync(int companyId, SaveBrandingDto dto);
}

public interface IReportsRepository
{
    Task<List<CompanyReportDto>> GetCompanyReportAsync(DateTime? fromDate, DateTime? toDate);
    Task<List<SubscriptionReportDto>> GetSubscriptionReportAsync();
    Task<List<UsageReportDto>> GetUsageReportAsync();
}
