using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.BAL.Interfaces;

public interface ICompanyAdminAuthService
{
    Task<CompanyAdminLoginResponseDto?> LoginAsync(CompanyAdminLoginRequestDto dto);
    Task<CompanyAdminLoginResponseDto?> ImpersonateAsync(int companyId);
    Task<CompanyAdminLoginResponseDto?> RefreshTokenAsync(string refreshToken);
    Task LogoutAsync(string refreshToken);
    Task<(bool Success, string Message)> ForgotPasswordAsync(string email);
    Task<(bool Success, string Message)> VerifyOtpAsync(string email, string otp);
    Task<(bool Success, string Message)> ResetPasswordAsync(string email, string otp, string newPassword);
}

public interface ICompanyAdminDashboardService
{
    Task<CompanyAdminDashboardStatsDto>  GetStatsAsync(int companyId);
    Task<CompanyAdminDashboardChartsDto> GetChartsAsync(int companyId);
}

public interface IEmployeeService
{
    Task<EmployeeListResponseDto>           GetAllAsync(int companyId, string? search, string? status, string? department, int? roleId, int page, int pageSize);
    Task<EmployeeDto?>                      GetByIdAsync(int id, int companyId);
    Task<int>                               SaveAsync(int companyId, SaveEmployeeDto dto);
    Task                                    SetStatusAsync(int id, int companyId, bool isActive);
    Task                                    ResetPasswordAsync(int id, int companyId, ResetPasswordDto dto);
    Task<List<ManagerDropdownDto>>          GetManagersAsync(int companyId);
    Task<string>                            DeleteAsync(int id, int companyId);
}

public interface IRoleService
{
    Task<List<RoleDto>>  GetAllAsync(int companyId);
    Task<RoleDto?>       GetByIdAsync(int id, int companyId);
    Task<int>            SaveAsync(int companyId, SaveRoleDto dto);
    Task<string>         DeleteAsync(int id, int companyId);
    Task<int>            CloneAsync(int sourceId, int companyId, CloneRoleDto dto);
}

public interface IPermissionService
{
    Task<List<RolePermissionDto>> GetRolePermissionsAsync(int roleId, int companyId);
    Task                          SaveAllPermissionsAsync(int roleId, int companyId, SavePermissionsDto dto);
    Task<List<string>>            GetRoleMenusAsync(int roleId, int companyId);
    Task                          SaveRoleMenusAsync(int roleId, int companyId, List<string> menuPaths);
}

public interface ICompanySettingsService
{
    Task<CompanySettingsDto?> GetAsync(int companyId);
    Task                      SaveAsync(int companyId, SaveCompanySettingsDto dto);
}

public interface IAuditLogService
{
    Task                      LogAsync(int companyId, LogAuditEventDto dto);
    Task<AuditLogListResponseDto> GetAllAsync(int companyId, DateTime? fromDate, DateTime? toDate, string? action, int page, int pageSize);
}
