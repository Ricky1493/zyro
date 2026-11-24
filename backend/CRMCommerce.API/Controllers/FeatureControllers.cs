using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Module;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs.ProductHierarchy;
using CRMCommerce.MODEL.DTOs.CRMConfig;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Branding;
using CRMCommerce.MODEL.DTOs.Reports;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers;

// ── Module Controller ────────────────────────────────────────────────
[ApiController]
[Route("api/companies/{companyId:int}/modules")]
[Authorize(Roles = "SuperAdmin,CompanyAdmin")]
public class ModuleController : ControllerBase
{
    private readonly IModuleService _svc;
    public ModuleController(IModuleService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var data = await _svc.GetByCompanyIdAsync(companyId);
        return Ok(ApiResponse<CompanyModuleDto?>.Ok(data));
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveCompanyModuleDto dto)
    {
        await _svc.SaveAsync(companyId, dto);
        return Ok(ApiResponse<string>.Ok("Modules updated."));
    }
}

// ── Subscription Plans Controller ────────────────────────────────────
[ApiController]
[Route("api/plans")]
[Authorize(Roles = "SuperAdmin")]
public class SubscriptionPlanController : ControllerBase
{
    private readonly ISubscriptionService _svc;
    public SubscriptionPlanController(ISubscriptionService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var plans = await _svc.GetAllPlansAsync();
        return Ok(ApiResponse<List<PlanDto>>.Ok(plans));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var plan = await _svc.GetPlanByIdAsync(id);
        if (plan == null) return NotFound(ApiResponse<string>.Fail("Plan not found."));
        return Ok(ApiResponse<PlanDto>.Ok(plan));
    }

    [HttpPost]
    public async Task<IActionResult> Save([FromBody] SavePlanDto dto)
    {
        var id = await _svc.SavePlanAsync(dto);
        return Ok(ApiResponse<int>.Ok(id, dto.Id == 0 ? "Plan created." : "Plan updated."));
    }
}

// ── Company Subscription Controller ─────────────────────────────────
[ApiController]
[Route("api/companies/{companyId:int}/subscription")]
[Authorize(Roles = "SuperAdmin")]
public class SubscriptionController : ControllerBase
{
    private readonly ISubscriptionService _svc;
    public SubscriptionController(ISubscriptionService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var sub = await _svc.GetCompanySubscriptionAsync(companyId);
        return Ok(ApiResponse<CompanySubscriptionDto?>.Ok(sub));
    }

    [HttpPost("assign")]
    public async Task<IActionResult> Assign(int companyId, [FromBody] AssignPlanDto dto)
    {
        var id = await _svc.AssignPlanAsync(companyId, dto);
        return Ok(ApiResponse<int>.Ok(id, "Plan assigned."));
    }

    [HttpPost("renew")]
    public async Task<IActionResult> Renew(int companyId, [FromBody] RenewPlanDto dto)
    {
        await _svc.RenewPlanAsync(dto);
        return Ok(ApiResponse<string>.Ok("Subscription renewed."));
    }
}

// ── Product Hierarchy Controller ─────────────────────────────────────
[ApiController]
[Route("api/companies/{companyId:int}/hierarchy")]
[Authorize(Roles = "SuperAdmin")]
public class ProductHierarchyController : ControllerBase
{
    private readonly IProductHierarchyService _svc;
    public ProductHierarchyController(IProductHierarchyService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var data = await _svc.GetByCompanyIdAsync(companyId);
        return Ok(ApiResponse<List<ProductHierarchyDto>>.Ok(data));
    }

    [HttpPost]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveHierarchyLevelDto dto)
    {
        var id = await _svc.SaveLevelAsync(companyId, dto);
        return Ok(ApiResponse<int>.Ok(id, "Hierarchy level saved."));
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int companyId, int id)
    {
        await _svc.DeleteLevelAsync(id, companyId);
        return Ok(ApiResponse<string>.Ok("Hierarchy level deleted."));
    }
}

// ── CRM Config Controller ────────────────────────────────────────────
[ApiController]
[Route("api/companies/{companyId:int}/crm-config")]
[Authorize(Roles = "SuperAdmin")]
public class CRMConfigController : ControllerBase
{
    private readonly ICRMConfigService _svc;
    public CRMConfigController(ICRMConfigService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var data = await _svc.GetByCompanyIdAsync(companyId);
        return Ok(ApiResponse<CRMConfigDto?>.Ok(data));
    }

    [HttpPost]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveCRMConfigDto dto)
    {
        await _svc.SaveAsync(companyId, dto);
        return Ok(ApiResponse<string>.Ok("CRM config saved."));
    }
}

// ── Commerce Config Controller ───────────────────────────────────────
[ApiController]
[Route("api/companies/{companyId:int}/commerce-config")]
[Authorize]
public class CommerceConfigController : ControllerBase
{
    private readonly ICommerceConfigService _svc;
    public CommerceConfigController(ICommerceConfigService svc) => _svc = svc;

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var data = await _svc.GetByCompanyIdAsync(companyId);
        return Ok(ApiResponse<CommerceConfigDto?>.Ok(data));
    }

    [HttpPost]
    [Authorize(Roles = "SuperAdmin,CompanyAdmin")]
    public async Task<IActionResult> Save(int companyId, [FromBody] SaveCommerceConfigDto dto)
    {
        await _svc.SaveAsync(companyId, dto);
        return Ok(ApiResponse<string>.Ok("Commerce config saved."));
    }
}

// ── Branding Controller ──────────────────────────────────────────────
[ApiController]
[Route("api/companies/{companyId:int}/branding")]
[Authorize(Roles = "SuperAdmin,CompanyAdmin")]
public class BrandingController : ControllerBase
{
    private readonly IBrandingService _svc;
    private readonly IWebHostEnvironment _env;

    public BrandingController(IBrandingService svc, IWebHostEnvironment env)
    {
        _svc = svc;
        _env = env;
    }

    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var data = await _svc.GetByCompanyIdAsync(companyId);
        return Ok(ApiResponse<CompanyBrandingDto?>.Ok(data));
    }

    [HttpPost]
    public async Task<IActionResult> Save(int companyId, [FromForm] SaveBrandingDto dto,
        IFormFile? logo, IFormFile? favicon)
    {
        var uploadsDir = Path.Combine(_env.WebRootPath, "uploads");
        Directory.CreateDirectory(uploadsDir);

        if (logo != null)
        {
            var fileName = $"logo_{companyId}_{Guid.NewGuid()}{Path.GetExtension(logo.FileName)}";
            var filePath = Path.Combine(uploadsDir, fileName);
            await using var stream = new FileStream(filePath, FileMode.Create);
            await logo.CopyToAsync(stream);
            dto.LogoUrl = $"/uploads/{fileName}";
        }

        if (favicon != null)
        {
            var fileName = $"favicon_{companyId}_{Guid.NewGuid()}{Path.GetExtension(favicon.FileName)}";
            var filePath = Path.Combine(uploadsDir, fileName);
            await using var stream = new FileStream(filePath, FileMode.Create);
            await favicon.CopyToAsync(stream);
            dto.FaviconUrl = $"/uploads/{fileName}";
        }

        await _svc.SaveAsync(companyId, dto);
        return Ok(ApiResponse<string>.Ok("Branding saved."));
    }
}

// ── Reports Controller ───────────────────────────────────────────────
[ApiController]
[Route("api/reports")]
[Authorize(Roles = "SuperAdmin")]
public class ReportsController : ControllerBase
{
    private readonly IReportsService _svc;
    public ReportsController(IReportsService svc) => _svc = svc;

    [HttpGet("companies")]
    public async Task<IActionResult> CompanyReport(
        [FromQuery] DateTime? fromDate,
        [FromQuery] DateTime? toDate)
    {
        var data = await _svc.GetCompanyReportAsync(fromDate, toDate);
        return Ok(ApiResponse<List<CRMCommerce.MODEL.DTOs.Reports.CompanyReportDto>>.Ok(data));
    }

    [HttpGet("subscriptions")]
    public async Task<IActionResult> SubscriptionReport()
    {
        var data = await _svc.GetSubscriptionReportAsync();
        return Ok(ApiResponse<List<CRMCommerce.MODEL.DTOs.Reports.SubscriptionReportDto>>.Ok(data));
    }

    [HttpGet("usage")]
    public async Task<IActionResult> UsageReport()
    {
        var data = await _svc.GetUsageReportAsync();
        return Ok(ApiResponse<List<CRMCommerce.MODEL.DTOs.Reports.UsageReportDto>>.Ok(data));
    }
}
