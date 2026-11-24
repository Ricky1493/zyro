using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Dashboard;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = "SuperAdmin")]
public class DashboardController : ControllerBase
{
    private readonly IDashboardService _dashboardService;

    public DashboardController(IDashboardService dashboardService)
    {
        _dashboardService = dashboardService;
    }

    /// <summary>Get Dashboard Stats (counts)</summary>
    [HttpGet("stats")]
    public async Task<IActionResult> GetStats()
    {
        var data = await _dashboardService.GetStatsAsync();
        return Ok(ApiResponse<DashboardStatsDto>.Ok(data));
    }

    /// <summary>Get Dashboard Charts (company growth, leads, orders)</summary>
    [HttpGet("charts")]
    public async Task<IActionResult> GetCharts()
    {
        var data = await _dashboardService.GetChartsAsync();
        return Ok(ApiResponse<DashboardChartsDto>.Ok(data));
    }
}
