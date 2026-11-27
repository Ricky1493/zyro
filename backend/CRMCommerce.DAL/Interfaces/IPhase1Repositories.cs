using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.DAL.Interfaces;

// ── Auth ─────────────────────────────────────────────────────────────
public interface ICompanyAdminAuthRepository
{
    Task<(CompanyAdminLoginDbResult? User, List<CompanyAdminPermissionDbResult> Permissions)> LoginAsync(string email, string companyCode);
    Task<(CompanyAdminLoginDbResult? User, List<CompanyAdminPermissionDbResult> Permissions)> GetImpersonationDataAsync(int companyId);
    Task UpdateLastLoginAsync(int userId);
    Task SaveRefreshTokenAsync(int userId, int companyId, string token, DateTime expiresAt);
    Task<dynamic?> GetRefreshTokenAsync(string token);
    Task RevokeRefreshTokenAsync(string token);
    Task<(bool Success, int CompanyId, string FirstName, string Error)> SetOTPAsync(string email, string otp, int expiryMinutes);
    Task<(bool Success, string Error)> VerifyOTPAsync(string email, string otp);
    Task<(bool Success, string Error)> UpdatePasswordAsync(string email, string otp, string passwordHash);
}

// ── Dashboard ─────────────────────────────────────────────────────────
public interface ICompanyAdminDashboardRepository
{
    Task<CompanyAdminDashboardStatsDto>  GetStatsAsync(int companyId);
    Task<List<ChartDataPointDto>>        GetEmployeeGrowthAsync(int companyId);
    Task<List<ChartDataPointDto>>        GetLoginActivityAsync(int companyId);
}

// ── Employee ──────────────────────────────────────────────────────────
public interface IEmployeeRepository
{
    Task<(List<EmployeeDto> Items, int TotalCount)> GetAllAsync(int companyId, string? search, string? status, string? department, int? roleId, int page, int pageSize);
    Task<EmployeeDto?>                 GetByIdAsync(int id, int companyId);
    Task<int>                          SaveAsync(int companyId, SaveEmployeeDto dto, string? passwordHash);
    Task                               SetStatusAsync(int id, int companyId, bool isActive);
    Task                               ResetPasswordAsync(int id, int companyId, string passwordHash);
    Task<List<ManagerDropdownDto>>     GetManagersAsync(int companyId);
    Task<string>                       DeleteAsync(int id, int companyId);
}

// ── Role ──────────────────────────────────────────────────────────────
public interface IRoleRepository
{
    Task<List<RoleDto>> GetAllAsync(int companyId);
    Task<RoleDto?>      GetByIdAsync(int id, int companyId);
    Task<int>           SaveAsync(int companyId, SaveRoleDto dto);
    Task<string>        DeleteAsync(int id, int companyId);
    Task<int>           CloneAsync(int sourceId, int companyId, string newName);
}

// ── Permission ────────────────────────────────────────────────────────
public interface IPermissionRepository
{
    Task<List<RolePermissionDto>> GetRolePermissionsAsync(int roleId, int companyId);
    Task                          SavePermissionAsync(int roleId, int companyId, RolePermissionDto dto);
    Task                          SaveAllPermissionsAsync(int roleId, int companyId, List<RolePermissionDto> permissions);
    Task<List<string>>            GetRoleMenusAsync(int roleId, int companyId);
    Task                          SaveRoleMenusAsync(int roleId, int companyId, List<string> menuPaths);
}

// ── Settings ──────────────────────────────────────────────────────────
public interface ICompanySettingsRepository
{
    Task<CompanySettingsDto?> GetAsync(int companyId);
    Task                      SaveAsync(int companyId, SaveCompanySettingsDto dto);
}

// ── Audit Log ─────────────────────────────────────────────────────────
public interface IAuditLogRepository
{
    Task                          LogAsync(int companyId, LogAuditEventDto dto);
    Task<(List<AuditLogDto> Items, int TotalCount)> GetAllAsync(int companyId, DateTime? fromDate, DateTime? toDate, string? action, int page, int pageSize);
}
