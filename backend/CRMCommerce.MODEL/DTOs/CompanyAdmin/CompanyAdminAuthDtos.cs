namespace CRMCommerce.MODEL.DTOs.CompanyAdmin;

// ── AUTH ─────────────────────────────────────────────────────────────
public class CompanyAdminLoginRequestDto
{
    public string Email       { get; set; } = string.Empty;
    public string Password    { get; set; } = string.Empty;
    public string CompanyCode { get; set; } = string.Empty;
}

public class CompanyAdminLoginResponseDto
{
    public int     Id          { get; set; }
    public int     CompanyId   { get; set; }
    public string  FullName    { get; set; } = string.Empty;
    public string  Email       { get; set; } = string.Empty;
    public string  CompanyName { get; set; } = string.Empty;
    public string  CompanyCode { get; set; } = string.Empty;
    public string  RoleName    { get; set; } = string.Empty;
    public int     RoleId      { get; set; }
    public string  ThemeColor  { get; set; } = "#1976D2";
    public string  AccessToken  { get; set; } = string.Empty;
    public string  RefreshToken { get; set; } = string.Empty;
    public List<string> Permissions { get; set; } = new();
    public List<string> AllowedMenus { get; set; } = new();
}

public class CompanyAdminRefreshTokenRequestDto
{
    public string RefreshToken { get; set; } = string.Empty;
}

public class ForgotPasswordRequestDto
{
    public string Email { get; set; } = string.Empty;
}

public class VerifyOtpRequestDto
{
    public string Email { get; set; } = string.Empty;
    public string Otp { get; set; } = string.Empty;
}

public class ResetPasswordRequestDto
{
    public string Email { get; set; } = string.Empty;
    public string Otp { get; set; } = string.Empty;
    public string NewPassword { get; set; } = string.Empty;
}


// Internal — what the DB login SP returns
public class CompanyAdminLoginDbResult
{
    public int     Id              { get; set; }
    public int     CompanyId       { get; set; }
    public string  EmployeeCode    { get; set; } = string.Empty;
    public string  FirstName       { get; set; } = string.Empty;
    public string  LastName        { get; set; } = string.Empty;
    public string  Email           { get; set; } = string.Empty;
    public string  Mobile          { get; set; } = string.Empty;
    public string  PasswordHash    { get; set; } = string.Empty;
    public int     RoleId          { get; set; }
    public string  RoleName        { get; set; } = string.Empty;
    public string  CompanyName     { get; set; } = string.Empty;
    public string  CompanyCode     { get; set; } = string.Empty;
    public string  CompanyStatus   { get; set; } = string.Empty;
    public string  ThemeColor      { get; set; } = "#1976D2";
    public bool    IsActive        { get; set; }
}

public class CompanyAdminPermissionDbResult
{
    public string ModuleKey  { get; set; } = string.Empty;
    public bool   CanView    { get; set; }
    public bool   CanCreate  { get; set; }
    public bool   CanEdit    { get; set; }
    public bool   CanDelete  { get; set; }
    public bool   CanApprove { get; set; }
    public bool   CanExport  { get; set; }
}

// ── DASHBOARD ─────────────────────────────────────────────────────────
public class CompanyAdminDashboardStatsDto
{
    public int TotalEmployees    { get; set; }
    public int ActiveEmployees   { get; set; }
    public int InactiveEmployees { get; set; }
    public int TotalRoles        { get; set; }
    public int LoginsToday       { get; set; }
    public int LoginsThisMonth   { get; set; }
}

public class CompanyAdminDashboardChartsDto
{
    public List<ChartDataPointDto> EmployeeGrowth { get; set; } = new();
    public List<ChartDataPointDto> LoginActivity  { get; set; } = new();
}

public class ChartDataPointDto
{
    public string Label { get; set; } = string.Empty;
    public int    Value { get; set; }
}
