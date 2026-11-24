using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Company;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class CompanyController : ControllerBase
{
    private readonly ICompanyService _svc;
    private readonly IWebHostEnvironment _env;

    public CompanyController(ICompanyService svc, IWebHostEnvironment env)
    {
        _svc = svc;
        _env = env;
    }

    /// <summary>Get all companies (paginated + searchable)</summary>
    [HttpGet]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        var (items, total) = await _svc.GetAllAsync(search, status, page, pageSize);
        return Ok(ApiResponse<CompanyListResponseDto>.Ok(new CompanyListResponseDto
        {
            Items     = items,
            TotalCount = total,
            Page      = page,
            PageSize  = pageSize
        }));
    }

    /// <summary>Get company by ID</summary>
    [HttpGet("{id:int}")]
    [Authorize(Roles = "SuperAdmin,CompanyAdmin")]
    public async Task<IActionResult> GetById(int id)
    {
        if (User.IsInRole("CompanyAdmin"))
        {
            var userCompanyId = User.FindFirst("company_id")?.Value;
            if (userCompanyId != id.ToString())
                return Forbid();
        }
        var company = await _svc.GetByIdAsync(id);
        if (company == null) return NotFound(ApiResponse<string>.Fail("Company not found."));
        return Ok(ApiResponse<CompanyDto>.Ok(company));
    }

    /// <summary>Create or update company</summary>
    [HttpPost]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> Save([FromForm] CreateCompanyDto dto)
    {
        var logo = Request.Form.Files.FirstOrDefault(f => f.Name == "logo" || f.Name == "logoFile");
        if (logo != null)
        {
            var uploadsDir = Path.Combine(_env.WebRootPath, "uploads");
            Directory.CreateDirectory(uploadsDir);
            var fileName  = $"{Guid.NewGuid()}{Path.GetExtension(logo.FileName)}";
            var filePath  = Path.Combine(uploadsDir, fileName);
            await using var stream = new FileStream(filePath, FileMode.Create);
            await logo.CopyToAsync(stream);
            dto.LogoUrl = $"/uploads/{fileName}";
        }

        var id = await _svc.SaveAsync(dto);
        return Ok(ApiResponse<int>.Ok(id, dto.Id == 0 ? "Company created." : "Company updated."));
    }

    /// <summary>Set company status (active / inactive / suspended)</summary>
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> SetStatus(int id, [FromBody] SetCompanyStatusDto dto)
    {
        await _svc.SetStatusAsync(id, dto.Status);
        return Ok(ApiResponse<string>.Ok($"Company status updated to {dto.Status}."));
    }

    // ── Global Email Providers ──────────────────────────────────────────

    [HttpGet("~/api/email-providers/setup")]
    [AllowAnonymous]
    public async Task<IActionResult> SetupDatabase()
    {
        var sqlPath = Path.Combine(_env.ContentRootPath, "..", "..", "database", "08_email_settings_tables.sql");
        var sql = await System.IO.File.ReadAllTextAsync(sqlPath);
        
        using var conn = new MySql.Data.MySqlClient.MySqlConnection(
            new ConfigurationBuilder().AddJsonFile("appsettings.json").Build().GetConnectionString("DefaultConnection")
        );
        await Dapper.SqlMapper.ExecuteAsync(conn, sql);
        
        return Ok("Database tables for Email Settings created successfully!");
    }

    // ── Company Email Settings ──────────────────────────────────────────

    [HttpGet("{id:int}/email-settings")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> GetCompanyEmailSetting(int id)
    {
        var settings = await _svc.GetCompanyEmailSettingAsync(id);
        return Ok(ApiResponse<CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto>.Ok(settings));
    }

    [HttpPut("{id:int}/email-settings")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> SaveCompanyEmailSetting(int id, [FromBody] CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto dto)
    {
        dto.CompanyId = id;
        var settingId = await _svc.SaveCompanyEmailSettingAsync(dto);
        return Ok(ApiResponse<int>.Ok(settingId, "Company email settings saved."));
    }
}
