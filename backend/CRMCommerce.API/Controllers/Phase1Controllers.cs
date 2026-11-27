using System.Security.Claims;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers;

// ── Company Admin Auth ────────────────────────────────────────────────
[ApiController]
[Route("api/ca/auth")]
public class CompanyAdminAuthController : ControllerBase
{
    private readonly ICompanyAdminAuthService _svc;
    public CompanyAdminAuthController(ICompanyAdminAuthService svc) => _svc = svc;

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] CompanyAdminLoginRequestDto dto)
    {
        var result = await _svc.LoginAsync(dto);
        if (result == null)
            return Unauthorized(ApiResponse<string>.Fail("Invalid credentials or account inactive."));
        return Ok(ApiResponse<CompanyAdminLoginResponseDto>.Ok(result, "Login successful."));
    }

    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken([FromBody] CompanyAdminRefreshTokenRequestDto dto)
    {
        var result = await _svc.RefreshTokenAsync(dto.RefreshToken);
        if (result == null) return Unauthorized(ApiResponse<string>.Fail("Invalid or expired refresh token."));
        return Ok(ApiResponse<CompanyAdminLoginResponseDto>.Ok(result));
    }

    [HttpPost("logout")]
    [Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
    public async Task<IActionResult> Logout([FromBody] CompanyAdminRefreshTokenRequestDto dto)
    {
        await _svc.LogoutAsync(dto.RefreshToken);
        return Ok(ApiResponse<string>.Ok("Logged out successfully."));
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordRequestDto dto)
    {
        var (success, msg) = await _svc.ForgotPasswordAsync(dto.Email);
        return success ? Ok(ApiResponse<string>.Ok(msg)) : BadRequest(ApiResponse<string>.Fail(msg));
    }

    [HttpPost("verify-otp")]
    public async Task<IActionResult> VerifyOtp([FromBody] VerifyOtpRequestDto dto)
    {
        var (success, msg) = await _svc.VerifyOtpAsync(dto.Email, dto.Otp);
        return success ? Ok(ApiResponse<string>.Ok(msg)) : BadRequest(ApiResponse<string>.Fail(msg));
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordRequestDto dto)
    {
        var (success, msg) = await _svc.ResetPasswordAsync(dto.Email, dto.Otp, dto.NewPassword);
        return success ? Ok(ApiResponse<string>.Ok(msg)) : BadRequest(ApiResponse<string>.Fail(msg));
    }
}

// ── Company Admin Dashboard ───────────────────────────────────────────
[ApiController]
[Route("api/ca/{companyId:int}/dashboard")]
[Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
public class CompanyAdminDashboardController : ControllerBase
{
    private readonly ICompanyAdminDashboardService _svc;
    public CompanyAdminDashboardController(ICompanyAdminDashboardService svc) => _svc = svc;

    [HttpGet("stats")]
    public async Task<IActionResult> GetStats(int companyId)
    {
        var stats = await _svc.GetStatsAsync(companyId);
        return Ok(ApiResponse<CompanyAdminDashboardStatsDto>.Ok(stats));
    }

    [HttpGet("charts")]
    public async Task<IActionResult> GetCharts(int companyId)
    {
        var charts = await _svc.GetChartsAsync(companyId);
        return Ok(ApiResponse<CompanyAdminDashboardChartsDto>.Ok(charts));
    }
}

// ── Employee Controller ───────────────────────────────────────────────
[ApiController]
[Route("api/ca/{companyId:int}/employees")]
[Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
public class EmployeeController : ControllerBase
{
    private readonly IEmployeeService  _svc;
    private readonly IAuditLogService  _audit;

    public EmployeeController(IEmployeeService svc, IAuditLogService audit)
    {
        _svc   = svc;
        _audit = audit;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(
        int companyId,
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] string? department,
        [FromQuery] int?    roleId,
        [FromQuery] int     page     = 1,
        [FromQuery] int     pageSize = 15)
    {
        var result = await _svc.GetAllAsync(companyId, search, status, department, roleId, page, pageSize);
        return Ok(ApiResponse<EmployeeListResponseDto>.Ok(result));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int companyId, int id)
    {
        var emp = await _svc.GetByIdAsync(id, companyId);
        if (emp == null) return NotFound(ApiResponse<string>.Fail("Employee not found."));
        return Ok(ApiResponse<EmployeeDto>.Ok(emp));
    }

    [HttpGet("managers")]
    public async Task<IActionResult> GetManagers(int companyId)
    {
        var managers = await _svc.GetManagersAsync(companyId);
        return Ok(ApiResponse<List<ManagerDropdownDto>>.Ok(managers));
    }

    [HttpPost]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveEmployeeDto dto)
    {
        int id;
        try
        {
            id = await _svc.SaveAsync(companyId, dto);
        }
        catch (MySql.Data.MySqlClient.MySqlException ex) when (ex.Number == 1062)
        {
            var msg = ex.Message.Contains("email", StringComparison.OrdinalIgnoreCase)
                ? $"An employee with email '{dto.Email}' already exists."
                : ex.Message.Contains("code", StringComparison.OrdinalIgnoreCase)
                    ? $"An employee with code '{dto.EmployeeCode}' already exists."
                    : "An employee with this email or code already exists.";
            return BadRequest(ApiResponse<string>.Fail(msg));
        }
        var userName = User.FindFirstValue(ClaimTypes.Name) ?? "Admin";
        await _audit.LogAsync(companyId, new LogAuditEventDto
        {
            UserId      = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0"),
            UserName    = userName,
            Action      = dto.Id == 0 ? "EMPLOYEE_CREATED" : "EMPLOYEE_UPDATED",
            EntityType  = "company_users",
            EntityId    = id,
            Description = $"Employee {dto.FirstName} {dto.LastName} {(dto.Id == 0 ? "created" : "updated")}.",
            IpAddress   = HttpContext.Connection.RemoteIpAddress?.ToString(),
        });
        return Ok(ApiResponse<int>.Ok(id, dto.Id == 0 ? "Employee created." : "Employee updated."));
    }

    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> SetStatus(int companyId, int id, [FromBody] SetEmployeeStatusDto dto)
    {
        await _svc.SetStatusAsync(id, companyId, dto.IsActive);
        return Ok(ApiResponse<string>.Ok($"Employee {(dto.IsActive ? "activated" : "deactivated")}."));
    }

    [HttpPost("{id:int}/reset-password")]
    public async Task<IActionResult> ResetPassword(int companyId, int id, [FromBody] ResetPasswordDto dto)
    {
        await _svc.ResetPasswordAsync(id, companyId, dto);
        return Ok(ApiResponse<string>.Ok("Password reset successfully."));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int companyId, int id)
    {
        var error = await _svc.DeleteAsync(id, companyId);
        if (!string.IsNullOrEmpty(error)) return BadRequest(ApiResponse<string>.Fail(error));
        return Ok(ApiResponse<string>.Ok("Employee deleted successfully."));
    }
}

// ── Role Controller ───────────────────────────────────────────────────
[ApiController]
[Route("api/ca/{companyId:int}/roles")]
[Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
public class RoleController : ControllerBase
{
    private readonly IRoleService      _svc;
    private readonly IAuditLogService  _audit;

    public RoleController(IRoleService svc, IAuditLogService audit)
    {
        _svc   = svc;
        _audit = audit;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll(int companyId)
    {
        var roles = await _svc.GetAllAsync(companyId);
        return Ok(ApiResponse<List<RoleDto>>.Ok(roles));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int companyId, int id)
    {
        var role = await _svc.GetByIdAsync(id, companyId);
        if (role == null) return NotFound(ApiResponse<string>.Fail("Role not found."));
        return Ok(ApiResponse<RoleDto>.Ok(role));
    }

    [HttpPost]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveRoleDto dto)
    {
        var id = await _svc.SaveAsync(companyId, dto);
        await _audit.LogAsync(companyId, new LogAuditEventDto
        {
            UserId      = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0"),
            UserName    = User.FindFirstValue(ClaimTypes.Name) ?? "",
            Action      = dto.Id == 0 ? "ROLE_CREATED" : "ROLE_UPDATED",
            EntityType  = "company_roles",
            EntityId    = id,
            Description = $"Role '{dto.RoleName}' {(dto.Id == 0 ? "created" : "updated")}.",
        });
        return Ok(ApiResponse<int>.Ok(id, dto.Id == 0 ? "Role created." : "Role updated."));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int companyId, int id)
    {
        var error = await _svc.DeleteAsync(id, companyId);
        if (!string.IsNullOrEmpty(error))
            return Conflict(ApiResponse<string>.Fail(error));
        return Ok(ApiResponse<string>.Ok("Role deleted."));
    }

    [HttpPost("{id:int}/clone")]
    public async Task<IActionResult> Clone(int companyId, int id, [FromBody] CloneRoleDto dto)
    {
        var newId = await _svc.CloneAsync(id, companyId, dto);
        return Ok(ApiResponse<int>.Ok(newId, $"Role cloned as '{dto.NewName}'."));
    }
}

// ── Permission Controller ─────────────────────────────────────────────
[ApiController]
[Route("api/ca/{companyId:int}/roles/{roleId:int}/permissions")]
[Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
public class PermissionController : ControllerBase
{
    private readonly IPermissionService _svc;
    public PermissionController(IPermissionService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId, int roleId)
    {
        var perms = await _svc.GetRolePermissionsAsync(roleId, companyId);
        return Ok(ApiResponse<List<RolePermissionDto>>.Ok(perms));
    }

    [HttpPost]
    public async Task<IActionResult> SaveAll(int companyId, int roleId, [FromBody] SavePermissionsDto dto)
    {
        await _svc.SaveAllPermissionsAsync(roleId, companyId, dto);
        return Ok(ApiResponse<string>.Ok("Permissions saved."));
    }

    [HttpGet("~/api/ca/{companyId:int}/roles/{roleId:int}/menus")]
    [Authorize]
    public async Task<IActionResult> GetMenus(int companyId, int roleId)
    {
        var menus = await _svc.GetRoleMenusAsync(roleId, companyId);
        return Ok(ApiResponse<List<string>>.Ok(menus));
    }

    [HttpPut("~/api/ca/{companyId:int}/roles/{roleId:int}/menus")]
    public async Task<IActionResult> SaveMenus(int companyId, int roleId, [FromBody] List<string> menuPaths)
    {
        await _svc.SaveRoleMenusAsync(roleId, companyId, menuPaths ?? new List<string>());
        return Ok(ApiResponse<string>.Ok("Role menus saved."));
    }
}

// ── Company Settings Controller ───────────────────────────────────────
[ApiController]
[Route("api/ca/{companyId:int}/settings")]
[Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
public class CompanyAdminSettingsController : ControllerBase
{
    private readonly ICompanySettingsService _svc;
    public CompanyAdminSettingsController(ICompanySettingsService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var settings = await _svc.GetAsync(companyId);
        return Ok(ApiResponse<CompanySettingsDto?>.Ok(settings));
    }

    [HttpPost]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveCompanySettingsDto dto)
    {
        await _svc.SaveAsync(companyId, dto);
        return Ok(ApiResponse<string>.Ok("Settings saved."));
    }
}

// ── Audit Log Controller ──────────────────────────────────────────────
[ApiController]
[Route("api/ca/{companyId:int}/audit-logs")]
[Authorize(Roles = $"{AppConstants.CompanyAdminRole},{AppConstants.SuperAdminRole}")]
public class AuditLogController : ControllerBase
{
    private readonly IAuditLogService _svc;
    public AuditLogController(IAuditLogService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        int companyId,
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate,
        [FromQuery] string?   action,
        [FromQuery] int       page     = 1,
        [FromQuery] int       pageSize = 20)
    {
        var result = await _svc.GetAllAsync(companyId, fromDate, toDate, action, page, pageSize);
        return Ok(ApiResponse<AuditLogListResponseDto>.Ok(result));
    }
}
