namespace CRMCommerce.MODEL.DTOs.CompanyAdmin;

// ── Request: Create First Company Admin (Super Admin action) ──────
public class CreateFirstCompanyAdminDto
{
    public string EmployeeCode  { get; set; } = string.Empty;
    public string FirstName     { get; set; } = string.Empty;
    public string LastName      { get; set; } = string.Empty;
    public string Mobile        { get; set; } = string.Empty;
    public string Email         { get; set; } = string.Empty;
    public string Password      { get; set; } = string.Empty;
    public string? Department   { get; set; }
    public string? Designation  { get; set; }
}

// ── Request: Update Company Admin (Super Admin action) ──────
public class UpdateCompanyAdminDto
{
    public string EmployeeCode  { get; set; } = string.Empty;
    public string FirstName     { get; set; } = string.Empty;
    public string LastName      { get; set; } = string.Empty;
    public string Mobile        { get; set; } = string.Empty;
    public string Email         { get; set; } = string.Empty;
    public string? Password     { get; set; } // Optional
    public string? Department   { get; set; }
    public string? Designation  { get; set; }
}

// ── Response: Company Admin User (returned by Super Admin queries) ─
public class CompanyAdminUserDto
{
    public int      Id              { get; set; }
    public int      CompanyId       { get; set; }
    public string   EmployeeCode    { get; set; } = string.Empty;
    public string   FirstName       { get; set; } = string.Empty;
    public string   LastName        { get; set; } = string.Empty;
    public string   Mobile          { get; set; } = string.Empty;
    public string   Email           { get; set; } = string.Empty;
    public string?  Department      { get; set; }
    public string?  Designation     { get; set; }
    public string   RoleName        { get; set; } = string.Empty;
    public bool     IsActive        { get; set; }
    public DateTime? LastLoginAt    { get; set; }
    public DateTime CreatedAt       { get; set; }

    // Computed
    public string FullName => $"{FirstName} {LastName}".Trim();
}

// ── Response: Company Admin status check ──────────────────────────
public class CompanyAdminStatusDto
{
    public bool HasAdmin    { get; set; }
    public int  TotalUsers  { get; set; }
}
