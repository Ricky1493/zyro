namespace CRMCommerce.MODEL.DTOs.CompanyAdmin;

// ── EMPLOYEE ──────────────────────────────────────────────────────────
public class EmployeeDto
{
    public int      Id                    { get; set; }
    public int      CompanyId             { get; set; }
    public string   EmployeeCode          { get; set; } = string.Empty;
    public string   FirstName             { get; set; } = string.Empty;
    public string   LastName              { get; set; } = string.Empty;
    public string   FullName              { get; set; } = string.Empty;
    public string   Mobile                { get; set; } = string.Empty;
    public string   Email                 { get; set; } = string.Empty;
    public string?  Department            { get; set; }
    public string?  Designation           { get; set; }
    public int?     ReportingManagerId    { get; set; }
    public string?  ReportingManagerName  { get; set; }
    public int?     RoleId                { get; set; }
    public string?  RoleName              { get; set; }
    public bool     IsActive              { get; set; }
    public DateTime? LastLoginAt          { get; set; }
    public DateTime CreatedAt             { get; set; }
}

public class EmployeeListResponseDto
{
    public List<EmployeeDto> Items     { get; set; } = new();
    public int               TotalCount{ get; set; }
    public int               Page      { get; set; }
    public int               PageSize  { get; set; }
}

public class SaveEmployeeDto
{
    public int      Id                  { get; set; }
    public string   EmployeeCode        { get; set; } = string.Empty;
    public string   FirstName           { get; set; } = string.Empty;
    public string   LastName            { get; set; } = string.Empty;
    public string   Mobile              { get; set; } = string.Empty;
    public string   Email               { get; set; } = string.Empty;
    public string?  Password            { get; set; }   // null on edit (unless reset)
    public string?  Department          { get; set; }
    public string?  Designation         { get; set; }
    public int?     ReportingManagerId  { get; set; }
    public int      RoleId              { get; set; }
    public bool     IsActive            { get; set; } = true;
}

public class SetEmployeeStatusDto
{
    public bool IsActive { get; set; }
}

public class ResetPasswordDto
{
    public string NewPassword { get; set; } = string.Empty;
}

public class ManagerDropdownDto
{
    public int    Id       { get; set; }
    public string FullName { get; set; } = string.Empty;
}

// ── ROLE ──────────────────────────────────────────────────────────────
public class RoleDto
{
    public int      Id           { get; set; }
    public int      CompanyId    { get; set; }
    public string   RoleName     { get; set; } = string.Empty;
    public string?  Description  { get; set; }
    public bool     IsSystemRole { get; set; }
    public bool     IsActive     { get; set; }
    public int      UserCount    { get; set; }
    public DateTime CreatedAt    { get; set; }
    public DateTime UpdatedAt    { get; set; }
}

public class SaveRoleDto
{
    public int     Id          { get; set; }
    public string  RoleName    { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool    IsActive    { get; set; } = true;
}

public class CloneRoleDto
{
    public string NewName { get; set; } = string.Empty;
}

// ── PERMISSION ────────────────────────────────────────────────────────
public class RolePermissionDto
{
    public string ModuleKey  { get; set; } = string.Empty;
    public bool   CanView    { get; set; }
    public bool   CanCreate  { get; set; }
    public bool   CanEdit    { get; set; }
    public bool   CanDelete  { get; set; }
    public bool   CanApprove { get; set; }
    public bool   CanExport  { get; set; }
}

public class SavePermissionsDto
{
    public List<RolePermissionDto> Permissions { get; set; } = new();
}

// ── SETTINGS ──────────────────────────────────────────────────────────
public class CompanySettingsDto
{
    public int    Id                     { get; set; }
    public int    CompanyId              { get; set; }
    public string Timezone               { get; set; } = "Asia/Kolkata";
    public string DateFormat             { get; set; } = "DD/MM/YYYY";
    public string Currency               { get; set; } = "INR";
    public bool   NotifyEmail            { get; set; } = true;
    public bool   NotifySms              { get; set; }
    public int    SessionTimeoutMinutes  { get; set; } = 60;
    public int    PasswordMinLength      { get; set; } = 8;
    public bool   Require2Fa             { get; set; }
    public DateTime UpdatedAt            { get; set; }
}

public class SaveCompanySettingsDto
{
    public string Timezone               { get; set; } = "Asia/Kolkata";
    public string DateFormat             { get; set; } = "DD/MM/YYYY";
    public string Currency               { get; set; } = "INR";
    public bool   NotifyEmail            { get; set; } = true;
    public bool   NotifySms              { get; set; }
    public int    SessionTimeoutMinutes  { get; set; } = 60;
    public int    PasswordMinLength      { get; set; } = 8;
    public bool   Require2Fa             { get; set; }
}

// ── AUDIT LOG ─────────────────────────────────────────────────────────
public class AuditLogDto
{
    public int      Id          { get; set; }
    public int      CompanyId   { get; set; }
    public int?     UserId      { get; set; }
    public string?  UserName    { get; set; }
    public string   Action      { get; set; } = string.Empty;
    public string?  EntityType  { get; set; }
    public int?     EntityId    { get; set; }
    public string?  Description { get; set; }
    public string?  IpAddress   { get; set; }
    public DateTime CreatedAt   { get; set; }
}

public class AuditLogListResponseDto
{
    public List<AuditLogDto> Items     { get; set; } = new();
    public int               TotalCount{ get; set; }
    public int               Page      { get; set; }
    public int               PageSize  { get; set; }
}

public class LogAuditEventDto
{
    public int     UserId      { get; set; }
    public string  UserName    { get; set; } = string.Empty;
    public string  Action      { get; set; } = string.Empty;
    public string? EntityType  { get; set; }
    public int?    EntityId    { get; set; }
    public string? Description { get; set; }
    public string? IpAddress   { get; set; }
}
