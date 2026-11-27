using System.Data;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.DAL.Repositories;

// ── Auth Repository ───────────────────────────────────────────────────
public class CompanyAdminAuthRepository : ICompanyAdminAuthRepository
{
    private readonly string _cs;
    public CompanyAdminAuthRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<(CompanyAdminLoginDbResult? User, List<CompanyAdminPermissionDbResult> Permissions)>
        LoginAsync(string email, string companyCode)
    {
        using var conn = Conn();
        using var multi = await conn.QueryMultipleAsync(
            "sp_CompanyAdmin_Login",
            new { p_email = email, p_company_code = companyCode },
            commandType: CommandType.StoredProcedure);

        var user        = await multi.ReadFirstOrDefaultAsync<CompanyAdminLoginDbResult>();
        var permissions = (await multi.ReadAsync<CompanyAdminPermissionDbResult>()).ToList();
        return (user, permissions);
    }

    public async Task<(CompanyAdminLoginDbResult? User, List<CompanyAdminPermissionDbResult> Permissions)>
        GetImpersonationDataAsync(int companyId)
    {
        using var conn = Conn();
        var userSql = @"
            SELECT
                cu.id, cu.company_id, cu.employee_code,
                cu.first_name, cu.last_name, cu.email, cu.mobile,
                cu.password_hash, cu.department, cu.designation,
                cu.role_id, cu.is_active, cu.last_login_at,
                cr.role_name,
                c.company_name, c.company_code, c.status AS company_status,
                c.theme_color
            FROM company_users cu
            JOIN companies c ON c.id = cu.company_id
            LEFT JOIN company_roles cr ON cr.id = cu.role_id AND cr.company_id = cu.company_id
            WHERE cu.company_id = @CompanyId AND cu.is_active = 1
            ORDER BY cu.id ASC
            LIMIT 1;";

        var user = await conn.QueryFirstOrDefaultAsync<CompanyAdminLoginDbResult>(userSql, new { CompanyId = companyId });
        
        if (user == null)
            return (null, new List<CompanyAdminPermissionDbResult>());

        var permSql = @"
            SELECT
                cp.module_key, cp.can_view, cp.can_create, cp.can_edit,
                cp.can_delete, cp.can_approve, cp.can_export
            FROM company_permissions cp
            WHERE cp.role_id = @RoleId AND cp.company_id = @CompanyId;";

        var permissions = (await conn.QueryAsync<CompanyAdminPermissionDbResult>(permSql, new { RoleId = user.RoleId, CompanyId = companyId })).ToList();

        return (user, permissions);
    }

    public async Task UpdateLastLoginAsync(int userId)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_CompanyAdmin_UpdateLastLogin",
            new { p_user_id = userId }, commandType: CommandType.StoredProcedure);
    }

    public async Task SaveRefreshTokenAsync(int userId, int companyId, string token, DateTime expiresAt)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_CompanyAdmin_SaveRefreshToken",
            new { p_user_id = userId, p_company_id = companyId, p_token = token, p_expires_at = expiresAt },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<dynamic?> GetRefreshTokenAsync(string token)
    {
        using var conn = Conn();
        return await conn.QueryFirstOrDefaultAsync(
            "sp_CompanyAdmin_GetRefreshToken",
            new { p_token = token },
            commandType: CommandType.StoredProcedure);
    }

    public async Task RevokeRefreshTokenAsync(string token)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_CompanyAdmin_RevokeRefreshToken",
            new { p_token = token }, commandType: CommandType.StoredProcedure);
    }

    public async Task<(bool Success, int CompanyId, string FirstName, string Error)> SetOTPAsync(string email, string otp, int expiryMinutes)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_CompanyUser_SetOTP",
            new { p_email = email, p_otp = otp, p_expiry_minutes = expiryMinutes },
            commandType: CommandType.StoredProcedure);

        if (result != null && result.success == 1)
            return (true, (int)result.company_id, (string)result.first_name, "");

        return (false, 0, "", result?.error_message ?? "Failed to set OTP.");
    }

    public async Task<(bool Success, string Error)> VerifyOTPAsync(string email, string otp)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_CompanyUser_VerifyOTP",
            new { p_email = email, p_otp = otp },
            commandType: CommandType.StoredProcedure);

        if (result != null && result.success == 1)
            return (true, "");

        return (false, result?.error_message ?? "Failed to verify OTP.");
    }

    public async Task<(bool Success, string Error)> UpdatePasswordAsync(string email, string otp, string passwordHash)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_CompanyUser_UpdatePassword",
            new { p_email = email, p_otp = otp, p_password_hash = passwordHash },
            commandType: CommandType.StoredProcedure);

        if (result != null && result.success == 1)
            return (true, "");

        return (false, result?.error_message ?? "Failed to update password.");
    }
}

// ── Dashboard Repository ──────────────────────────────────────────────
public class CompanyAdminDashboardRepository : ICompanyAdminDashboardRepository
{
    private readonly string _cs;
    public CompanyAdminDashboardRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<CompanyAdminDashboardStatsDto> GetStatsAsync(int companyId)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync<CompanyAdminDashboardStatsDto>(
            "sp_GetCompanyAdminDashboard", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        return result ?? new CompanyAdminDashboardStatsDto();
    }

    public async Task<List<ChartDataPointDto>> GetEmployeeGrowthAsync(int companyId)
    {
        using var conn = Conn();
        return (await conn.QueryAsync<ChartDataPointDto>(
            "sp_GetEmployeeGrowthChart", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<List<ChartDataPointDto>> GetLoginActivityAsync(int companyId)
    {
        using var conn = Conn();
        return (await conn.QueryAsync<ChartDataPointDto>(
            "sp_GetLoginActivityChart", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure)).ToList();
    }
}

// ── Employee Repository ───────────────────────────────────────────────
public class EmployeeRepository : IEmployeeRepository
{
    private readonly string _cs;
    public EmployeeRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<(List<EmployeeDto> Items, int TotalCount)> GetAllAsync(
        int companyId, string? search, string? status, string? department, int? roleId, int page, int pageSize)
    {
        using var conn = Conn();
        var p = new DynamicParameters();
        p.Add("p_company_id",  companyId);
        p.Add("p_search",      search);
        p.Add("p_status",      status);
        p.Add("p_department",  department);
        p.Add("p_role_id",     roleId ?? 0);
        p.Add("p_page",        page);
        p.Add("p_page_size",   pageSize);
        p.Add("p_total_count", dbType: DbType.Int32, direction: ParameterDirection.Output);

        var items = (await conn.QueryAsync<EmployeeDto>("sp_GetAllEmployees", p, commandType: CommandType.StoredProcedure)).ToList();
        return (items, p.Get<int>("p_total_count"));
    }

    public async Task<EmployeeDto?> GetByIdAsync(int id, int companyId)
    {
        using var conn = Conn();
        return await conn.QueryFirstOrDefaultAsync<EmployeeDto>(
            "sp_GetEmployeeById", new { p_id = id, p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task<int> SaveAsync(int companyId, SaveEmployeeDto dto, string? passwordHash)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_SaveEmployee",
            new
            {
                p_id                   = dto.Id,
                p_company_id           = companyId,
                p_employee_code        = dto.EmployeeCode,
                p_first_name           = dto.FirstName,
                p_last_name            = dto.LastName,
                p_mobile               = dto.Mobile,
                p_email                = dto.Email,
                p_password_hash        = passwordHash ?? "",
                p_department           = dto.Department,
                p_designation          = dto.Designation,
                p_reporting_manager_id = dto.ReportingManagerId ?? 0,
                p_role_id              = dto.RoleId,
                p_is_active            = dto.IsActive,
                p_created_by           = 0
            },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }

    public async Task SetStatusAsync(int id, int companyId, bool isActive)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_SetEmployeeStatus",
            new { p_id = id, p_company_id = companyId, p_is_active = isActive }, commandType: CommandType.StoredProcedure);
    }

    public async Task ResetPasswordAsync(int id, int companyId, string passwordHash)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_ResetEmployeePassword",
            new { p_id = id, p_company_id = companyId, p_password_hash = passwordHash }, commandType: CommandType.StoredProcedure);
    }

    public async Task<List<ManagerDropdownDto>> GetManagersAsync(int companyId)
    {
        using var conn = Conn();
        return (await conn.QueryAsync<ManagerDropdownDto>(
            "sp_GetEmployeeManagers", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<string> DeleteAsync(int id, int companyId)
    {
        using var conn = Conn();
        try {
            int rows = await conn.ExecuteAsync("DELETE FROM company_users WHERE id = @id AND company_id = @companyId", new { id, companyId });
            if (rows == 0) return "Employee not found.";
            return "";
        } catch {
            return "Cannot delete employee. They may have related data.";
        }
    }
}

// ── Role Repository ───────────────────────────────────────────────────
public class RoleRepository : IRoleRepository
{
    private readonly string _cs;
    public RoleRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<List<RoleDto>> GetAllAsync(int companyId)
    {
        using var conn = Conn();
        return (await conn.QueryAsync<RoleDto>(
            "sp_GetAllRoles", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<RoleDto?> GetByIdAsync(int id, int companyId)
    {
        using var conn = Conn();
        return await conn.QueryFirstOrDefaultAsync<RoleDto>(
            "sp_GetRoleById", new { p_id = id, p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task<int> SaveAsync(int companyId, SaveRoleDto dto)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_SaveRole",
            new { p_id = dto.Id, p_company_id = companyId, p_role_name = dto.RoleName, p_description = dto.Description, p_is_active = dto.IsActive },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }

    public async Task<string> DeleteAsync(int id, int companyId)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_DeleteRole", new { p_id = id, p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        return (string)(result?.error_message ?? "");
    }

    public async Task<int> CloneAsync(int sourceId, int companyId, string newName)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_CloneRole", new { p_source_id = sourceId, p_company_id = companyId, p_new_name = newName },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }
}

// ── Permission Repository ─────────────────────────────────────────────
public class PermissionRepository : IPermissionRepository
{
    private readonly string _cs;
    public PermissionRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<List<RolePermissionDto>> GetRolePermissionsAsync(int roleId, int companyId)
    {
        using var conn = Conn();
        return (await conn.QueryAsync<RolePermissionDto>(
            "sp_GetRolePermissions", new { p_role_id = roleId, p_company_id = companyId }, commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task SavePermissionAsync(int roleId, int companyId, RolePermissionDto dto)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_SaveRolePermission",
            new
            {
                p_role_id    = roleId, p_company_id = companyId,
                p_module_key = dto.ModuleKey,
                p_can_view   = dto.CanView,   p_can_create  = dto.CanCreate,
                p_can_edit   = dto.CanEdit,   p_can_delete  = dto.CanDelete,
                p_can_approve= dto.CanApprove,p_can_export  = dto.CanExport,
            },
            commandType: CommandType.StoredProcedure);
    }

    public async Task SaveAllPermissionsAsync(int roleId, int companyId, List<RolePermissionDto> permissions)
    {
        using var conn = Conn();
        conn.Open();
        foreach (var dto in permissions)
        {
            await conn.ExecuteAsync("sp_SaveRolePermission",
                new
                {
                    p_role_id    = roleId, p_company_id = companyId,
                    p_module_key = dto.ModuleKey,
                    p_can_view   = dto.CanView,   p_can_create  = dto.CanCreate,
                    p_can_edit   = dto.CanEdit,   p_can_delete  = dto.CanDelete,
                    p_can_approve= dto.CanApprove,p_can_export  = dto.CanExport,
                },
                commandType: CommandType.StoredProcedure);
        }
    }

    private static async Task EnsureMenuTableAsync(IDbConnection conn)
    {
        await conn.ExecuteAsync(@"
            CREATE TABLE IF NOT EXISTS role_menu_permissions (
                id INT AUTO_INCREMENT PRIMARY KEY,
                company_id INT NOT NULL,
                role_id INT NOT NULL,
                menu_path VARCHAR(150) NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY uq_role_menu (company_id, role_id, menu_path)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
    }

    public async Task<List<string>> GetRoleMenusAsync(int roleId, int companyId)
    {
        using var conn = Conn();
        await EnsureMenuTableAsync(conn);
        var list = await conn.QueryAsync<string>(
            "SELECT menu_path FROM role_menu_permissions WHERE company_id = @companyId AND role_id = @roleId ORDER BY id ASC",
            new { companyId, roleId });
        return list.ToList();
    }

    public async Task SaveRoleMenusAsync(int roleId, int companyId, List<string> menuPaths)
    {
        using var conn = Conn();
        conn.Open();
        await EnsureMenuTableAsync(conn);
        using var tran = conn.BeginTransaction();
        try
        {
            await conn.ExecuteAsync(
                "DELETE FROM role_menu_permissions WHERE company_id = @companyId AND role_id = @roleId",
                new { companyId, roleId }, tran);

            var cleanPaths = (menuPaths ?? new List<string>())
                .Where(p => !string.IsNullOrWhiteSpace(p))
                .Select(p => p.Trim())
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();

            foreach (var path in cleanPaths)
            {
                await conn.ExecuteAsync(
                    "INSERT INTO role_menu_permissions (company_id, role_id, menu_path) VALUES (@companyId, @roleId, @path)",
                    new { companyId, roleId, path }, tran);
            }
            tran.Commit();
        }
        catch
        {
            tran.Rollback();
            throw;
        }
    }
}

// ── Settings Repository ───────────────────────────────────────────────
public class CompanySettingsRepository : ICompanySettingsRepository
{
    private readonly string _cs;
    public CompanySettingsRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<CompanySettingsDto?> GetAsync(int companyId)
    {
        using var conn = Conn();
        return await conn.QueryFirstOrDefaultAsync<CompanySettingsDto>(
            "sp_GetCompanySettings", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
    }

    public async Task SaveAsync(int companyId, SaveCompanySettingsDto dto)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_SaveCompanySettings",
            new
            {
                p_company_id              = companyId,
                p_timezone                = dto.Timezone,
                p_date_format             = dto.DateFormat,
                p_currency                = dto.Currency,
                p_notify_email            = dto.NotifyEmail,
                p_notify_sms              = dto.NotifySms,
                p_session_timeout_minutes = dto.SessionTimeoutMinutes,
                p_password_min_length     = dto.PasswordMinLength,
                p_require_2fa             = dto.Require2Fa,
            },
            commandType: CommandType.StoredProcedure);
    }
}

// ── Audit Log Repository ──────────────────────────────────────────────
public class AuditLogRepository : IAuditLogRepository
{
    private readonly string _cs;
    public AuditLogRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task LogAsync(int companyId, LogAuditEventDto dto)
    {
        using var conn = Conn();
        await conn.ExecuteAsync("sp_LogAuditEvent",
            new
            {
                p_company_id  = companyId,
                p_user_id     = dto.UserId,
                p_user_name   = dto.UserName,
                p_action      = dto.Action,
                p_entity_type = dto.EntityType,
                p_entity_id   = dto.EntityId ?? 0,
                p_description = dto.Description,
                p_ip_address  = dto.IpAddress,
            },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<(List<AuditLogDto> Items, int TotalCount)> GetAllAsync(
        int companyId, DateTime? fromDate, DateTime? toDate, string? action, int page, int pageSize)
    {
        using var conn = Conn();
        var p = new DynamicParameters();
        p.Add("p_company_id",  companyId);
        p.Add("p_from_date",   fromDate?.ToString("yyyy-MM-dd"));
        p.Add("p_to_date",     toDate?.ToString("yyyy-MM-dd"));
        p.Add("p_action",      action);
        p.Add("p_page",        page);
        p.Add("p_page_size",   pageSize);
        p.Add("p_total_count", dbType: DbType.Int32, direction: ParameterDirection.Output);

        var items = (await conn.QueryAsync<AuditLogDto>("sp_GetAuditLogs", p, commandType: CommandType.StoredProcedure)).ToList();
        return (items, p.Get<int>("p_total_count"));
    }
}
