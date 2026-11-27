using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Helpers;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.BAL.Services;

// ── Company Admin Auth Service ────────────────────────────────────────
public class CompanyAdminAuthService : ICompanyAdminAuthService
{
    private readonly ICompanyAdminAuthRepository _repo;
    private readonly IPermissionRepository       _permRepo;
    private readonly JwtHelper                   _jwt;
    private readonly IEmailService               _emailSvc;

    public CompanyAdminAuthService(
        ICompanyAdminAuthRepository repo,
        IPermissionRepository permRepo,
        JwtHelper jwt,
        IEmailService emailSvc)
    {
        _repo = repo;
        _permRepo = permRepo;
        _jwt  = jwt;
        _emailSvc = emailSvc;
    }

    public async Task<CompanyAdminLoginResponseDto?> LoginAsync(CompanyAdminLoginRequestDto request)
    {
        var (user, permissions) = await _repo.LoginAsync(request.Email, request.CompanyCode);
        if (user == null) return null;
        if (!user.IsActive) return null;
        if (user.CompanyStatus?.ToLower() != "active") return null;
        if (!PasswordHelper.VerifyPassword(request.Password, user.PasswordHash)) return null;

        // Build permissions list: "module:action" format
        var permList = BuildPermissionList(permissions);

        var accessToken  = _jwt.GenerateCompanyAdminToken(
            user.Id, user.Email, $"{user.FirstName} {user.LastName}",
            user.CompanyId, user.CompanyCode, user.RoleId, user.RoleName, permList);
        var refreshToken = _jwt.GenerateRefreshToken();

        await _repo.UpdateLastLoginAsync(user.Id);
        await _repo.SaveRefreshTokenAsync(user.Id, user.CompanyId, refreshToken,
            DateTime.UtcNow.AddDays(AppConstants.RefreshTokenExpiryDays));

        var allowedMenus = await _permRepo.GetRoleMenusAsync(user.RoleId, user.CompanyId);

        return new CompanyAdminLoginResponseDto
        {
            Id           = user.Id,
            CompanyId    = user.CompanyId,
            FullName     = $"{user.FirstName} {user.LastName}",
            Email        = user.Email,
            CompanyName  = user.CompanyName,
            CompanyCode  = user.CompanyCode,
            RoleName     = user.RoleName,
            RoleId       = user.RoleId,
            ThemeColor   = user.ThemeColor,
            AccessToken  = accessToken,
            RefreshToken = refreshToken,
            Permissions  = permList,
            AllowedMenus = allowedMenus,
        };
    }

    public async Task<CompanyAdminLoginResponseDto?> ImpersonateAsync(int companyId)
    {
        var (user, permissions) = await _repo.GetImpersonationDataAsync(companyId);
        if (user == null) return null;
        if (!user.IsActive) return null;
        if (user.CompanyStatus?.ToLower() != "active") return null;

        // Build permissions list: "module:action" format
        var permList = BuildPermissionList(permissions);

        var accessToken  = _jwt.GenerateCompanyAdminToken(
            user.Id, user.Email, $"{user.FirstName} {user.LastName}",
            user.CompanyId, user.CompanyCode, user.RoleId, user.RoleName, permList);
        var refreshToken = _jwt.GenerateRefreshToken();

        await _repo.UpdateLastLoginAsync(user.Id);
        await _repo.SaveRefreshTokenAsync(user.Id, user.CompanyId, refreshToken,
            DateTime.UtcNow.AddDays(AppConstants.RefreshTokenExpiryDays));

        var allowedMenus = await _permRepo.GetRoleMenusAsync(user.RoleId, user.CompanyId);

        return new CompanyAdminLoginResponseDto
        {
            Id           = user.Id,
            CompanyId    = user.CompanyId,
            FullName     = $"{user.FirstName} {user.LastName}",
            Email        = user.Email,
            CompanyName  = user.CompanyName,
            CompanyCode  = user.CompanyCode,
            RoleName     = user.RoleName,
            RoleId       = user.RoleId,
            ThemeColor   = user.ThemeColor,
            AccessToken  = accessToken,
            RefreshToken = refreshToken,
            Permissions  = permList,
            AllowedMenus = allowedMenus,
        };
    }

    public async Task<CompanyAdminLoginResponseDto?> RefreshTokenAsync(string refreshToken)
    {
        var tokenData = await _repo.GetRefreshTokenAsync(refreshToken);
        if (tokenData == null) return null;

        DateTime expiresAt = tokenData.expires_at;
        if (expiresAt < DateTime.UtcNow) return null;

        int    userId      = (int)tokenData.user_id;
        int    companyId   = (int)tokenData.company_id;
        string email       = (string)tokenData.email;
        string firstName   = (string)tokenData.first_name;
        string lastName    = (string)tokenData.last_name;
        int    roleId      = (int)(tokenData.role_id ?? 0);
        string companyCode = (string)tokenData.company_code;

        var (user, permissions) = await _repo.LoginAsync(email, companyCode);
        if (user == null) return null;

        var permList     = BuildPermissionList(permissions);
        var newAccess    = _jwt.GenerateCompanyAdminToken(userId, email, $"{firstName} {lastName}",
                               companyId, companyCode, roleId, user.RoleName, permList);
        var newRefresh   = _jwt.GenerateRefreshToken();

        await _repo.RevokeRefreshTokenAsync(refreshToken);
        await _repo.SaveRefreshTokenAsync(userId, companyId, newRefresh,
            DateTime.UtcNow.AddDays(AppConstants.RefreshTokenExpiryDays));

        var allowedMenus = await _permRepo.GetRoleMenusAsync(roleId, companyId);

        return new CompanyAdminLoginResponseDto
        {
            Id           = userId,
            CompanyId    = companyId,
            FullName     = $"{firstName} {lastName}",
            Email        = email,
            CompanyName  = user.CompanyName,
            CompanyCode  = companyCode,
            RoleName     = user.RoleName,
            RoleId       = roleId,
            ThemeColor   = user.ThemeColor,
            AccessToken  = newAccess,
            RefreshToken = newRefresh,
            Permissions  = permList,
            AllowedMenus = allowedMenus,
        };
    }

    public async Task LogoutAsync(string refreshToken)
        => await _repo.RevokeRefreshTokenAsync(refreshToken);

    public async Task<(bool Success, string Message)> ForgotPasswordAsync(string email)
    {
        var otp = new Random().Next(100000, 999999).ToString();
        var (success, companyId, firstName, error) = await _repo.SetOTPAsync(email, otp, 15); // 15 mins expiry

        if (!success) return (false, error);

        var emailReq = new EmailRequest
        {
            ToEmail = email,
            Subject = "Password Reset Request",
            Body = $"<p>Hi {firstName},</p><p>Your password reset OTP is: <strong>{otp}</strong></p><p>It is valid for 15 minutes.</p>",
            IsHtml = true
        };

        var emailRes = await _emailSvc.SendEmailAsync(companyId, emailReq);
        if (!emailRes.Success)
            return (false, "OTP generated but failed to send email. " + emailRes.Message);

        return (true, "OTP sent to your email.");
    }

    public async Task<(bool Success, string Message)> VerifyOtpAsync(string email, string otp)
    {
        var (success, error) = await _repo.VerifyOTPAsync(email, otp);
        return success ? (true, "OTP verified.") : (false, error);
    }

    public async Task<(bool Success, string Message)> ResetPasswordAsync(string email, string otp, string newPassword)
    {
        var passwordHash = PasswordHelper.HashPassword(newPassword);
        var (success, error) = await _repo.UpdatePasswordAsync(email, otp, passwordHash);
        return success ? (true, "Password updated successfully.") : (false, error);
    }

    private static List<string> BuildPermissionList(List<CompanyAdminPermissionDbResult> perms)
    {
        var list = new List<string>();
        foreach (var p in perms)
        {
            if (p.CanView)    list.Add($"{p.ModuleKey}:view");
            if (p.CanCreate)  list.Add($"{p.ModuleKey}:create");
            if (p.CanEdit)    list.Add($"{p.ModuleKey}:edit");
            if (p.CanDelete)  list.Add($"{p.ModuleKey}:delete");
            if (p.CanApprove) list.Add($"{p.ModuleKey}:approve");
            if (p.CanExport)  list.Add($"{p.ModuleKey}:export");
        }
        return list;
    }
}

// ── Company Admin Dashboard Service ──────────────────────────────────
public class CompanyAdminDashboardService : ICompanyAdminDashboardService
{
    private readonly ICompanyAdminDashboardRepository _repo;
    public CompanyAdminDashboardService(ICompanyAdminDashboardRepository repo) => _repo = repo;

    public Task<CompanyAdminDashboardStatsDto> GetStatsAsync(int companyId)
        => _repo.GetStatsAsync(companyId);

    public async Task<CompanyAdminDashboardChartsDto> GetChartsAsync(int companyId)
    {
        var growth   = await _repo.GetEmployeeGrowthAsync(companyId);
        var activity = await _repo.GetLoginActivityAsync(companyId);
        return new CompanyAdminDashboardChartsDto { EmployeeGrowth = growth, LoginActivity = activity };
    }
}

// ── Employee Service ──────────────────────────────────────────────────
public class EmployeeService : IEmployeeService
{
    private readonly IEmployeeRepository _repo;
    public EmployeeService(IEmployeeRepository repo) => _repo = repo;

    public async Task<EmployeeListResponseDto> GetAllAsync(
        int companyId, string? search, string? status, string? department, int? roleId, int page, int pageSize)
    {
        var (items, total) = await _repo.GetAllAsync(companyId, search, status, department, roleId, page, pageSize);
        return new EmployeeListResponseDto { Items = items, TotalCount = total, Page = page, PageSize = pageSize };
    }

    public Task<EmployeeDto?> GetByIdAsync(int id, int companyId) => _repo.GetByIdAsync(id, companyId);

    public async Task<int> SaveAsync(int companyId, SaveEmployeeDto dto)
    {
        string? passwordHash = null;
        if (!string.IsNullOrWhiteSpace(dto.Password))
            passwordHash = PasswordHelper.HashPassword(dto.Password);
        return await _repo.SaveAsync(companyId, dto, passwordHash);
    }

    public Task SetStatusAsync(int id, int companyId, bool isActive)
        => _repo.SetStatusAsync(id, companyId, isActive);

    public Task ResetPasswordAsync(int id, int companyId, ResetPasswordDto dto)
        => _repo.ResetPasswordAsync(id, companyId, PasswordHelper.HashPassword(dto.NewPassword));

    public Task<List<ManagerDropdownDto>> GetManagersAsync(int companyId)
        => _repo.GetManagersAsync(companyId);

    public Task<string> DeleteAsync(int id, int companyId)
        => _repo.DeleteAsync(id, companyId);
}

// ── Role Service ──────────────────────────────────────────────────────
public class RoleService : IRoleService
{
    private readonly IRoleRepository _repo;
    public RoleService(IRoleRepository repo) => _repo = repo;

    public Task<List<RoleDto>>  GetAllAsync(int companyId)              => _repo.GetAllAsync(companyId);
    public Task<RoleDto?>       GetByIdAsync(int id, int companyId)     => _repo.GetByIdAsync(id, companyId);
    public Task<int>            SaveAsync(int companyId, SaveRoleDto dto)=> _repo.SaveAsync(companyId, dto);
    public Task<string>         DeleteAsync(int id, int companyId)      => _repo.DeleteAsync(id, companyId);
    public Task<int>            CloneAsync(int sourceId, int companyId, CloneRoleDto dto) => _repo.CloneAsync(sourceId, companyId, dto.NewName);
}

// ── Permission Service ────────────────────────────────────────────────
public class PermissionService : IPermissionService
{
    private readonly IPermissionRepository _repo;
    public PermissionService(IPermissionRepository repo) => _repo = repo;

    public Task<List<RolePermissionDto>> GetRolePermissionsAsync(int roleId, int companyId)
        => _repo.GetRolePermissionsAsync(roleId, companyId);

    public Task SaveAllPermissionsAsync(int roleId, int companyId, SavePermissionsDto dto)
        => _repo.SaveAllPermissionsAsync(roleId, companyId, dto.Permissions);

    public Task<List<string>> GetRoleMenusAsync(int roleId, int companyId)
        => _repo.GetRoleMenusAsync(roleId, companyId);

    public Task SaveRoleMenusAsync(int roleId, int companyId, List<string> menuPaths)
        => _repo.SaveRoleMenusAsync(roleId, companyId, menuPaths);
}

// ── Company Settings Service ──────────────────────────────────────────
public class CompanySettingsService : ICompanySettingsService
{
    private readonly ICompanySettingsRepository _repo;
    public CompanySettingsService(ICompanySettingsRepository repo) => _repo = repo;

    public Task<CompanySettingsDto?> GetAsync(int companyId)                          => _repo.GetAsync(companyId);
    public Task                      SaveAsync(int companyId, SaveCompanySettingsDto dto) => _repo.SaveAsync(companyId, dto);
}

// ── Audit Log Service ─────────────────────────────────────────────────
public class AuditLogService : IAuditLogService
{
    private readonly IAuditLogRepository _repo;
    public AuditLogService(IAuditLogRepository repo) => _repo = repo;

    public Task LogAsync(int companyId, LogAuditEventDto dto) => _repo.LogAsync(companyId, dto);

    public async Task<AuditLogListResponseDto> GetAllAsync(
        int companyId, DateTime? fromDate, DateTime? toDate, string? action, int page, int pageSize)
    {
        var (items, total) = await _repo.GetAllAsync(companyId, fromDate, toDate, action, page, pageSize);
        return new AuditLogListResponseDto { Items = items, TotalCount = total, Page = page, PageSize = pageSize };
    }
}
