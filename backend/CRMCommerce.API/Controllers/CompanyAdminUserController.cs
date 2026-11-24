using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;
using FluentValidation;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers;

/// <summary>
/// Super Admin — Manage Company Admin Users
/// </summary>
[ApiController]
[Route("api/company/{companyId:int}/admin-user")]
[Authorize(Roles = "SuperAdmin")]
public class CompanyAdminUserController : ControllerBase
{
    private readonly ISuperAdminCompanyUserService _svc;
    private readonly ICompanyAdminAuthService _authSvc;
    private readonly IValidator<CreateFirstCompanyAdminDto> _createValidator;
    private readonly IValidator<UpdateCompanyAdminDto> _updateValidator;

    public CompanyAdminUserController(
        ISuperAdminCompanyUserService svc,
        ICompanyAdminAuthService authSvc,
        IValidator<CreateFirstCompanyAdminDto> createValidator,
        IValidator<UpdateCompanyAdminDto> updateValidator)
    {
        _svc             = svc;
        _authSvc         = authSvc;
        _createValidator = createValidator;
        _updateValidator = updateValidator;
    }

    /// <summary>Get company admin status (has admin? how many users?)</summary>
    [HttpGet("status")]
    public async Task<IActionResult> GetStatus(int companyId)
    {
        var status = await _svc.GetCompanyAdminStatusAsync(companyId);
        return Ok(ApiResponse<CompanyAdminStatusDto>.Ok(status));
    }

    /// <summary>Get the first Company Admin user for a company</summary>
    [HttpGet]
    public async Task<IActionResult> Get(int companyId)
    {
        var user = await _svc.GetCompanyAdminUserAsync(companyId);
        return Ok(ApiResponse<CompanyAdminUserDto?>.Ok(user));
    }

    /// <summary>Create the first Company Admin user (Super Admin action)</summary>
    [HttpPost]
    public async Task<IActionResult> Create(int companyId, [FromBody] CreateFirstCompanyAdminDto dto)
    {
        var validation = await _createValidator.ValidateAsync(dto);
        if (!validation.IsValid)
        {
            var errors = validation.Errors.Select(e => e.ErrorMessage).ToList();
            return BadRequest(ApiResponse<string>.Fail("Validation failed.", errors));
        }

        var (newId, error) = await _svc.CreateFirstCompanyAdminAsync(companyId, dto);

        if (!string.IsNullOrEmpty(error))
            return Conflict(ApiResponse<string>.Fail(error));

        if (newId == 0)
            return BadRequest(ApiResponse<string>.Fail("Failed to create company admin user."));

        return Ok(ApiResponse<int>.Ok(newId, "Company Admin user created successfully."));
    }

    /// <summary>Update an existing Company Admin user</summary>
    [HttpPut("{userId:int}")]
    public async Task<IActionResult> Update(int companyId, int userId, [FromBody] UpdateCompanyAdminDto dto)
    {
        var validation = await _updateValidator.ValidateAsync(dto);
        if (!validation.IsValid)
        {
            var errors = validation.Errors.Select(e => e.ErrorMessage).ToList();
            return BadRequest(ApiResponse<string>.Fail("Validation failed.", errors));
        }

        var (updatedId, error) = await _svc.UpdateCompanyAdminAsync(userId, companyId, dto);

        if (!string.IsNullOrEmpty(error))
            return Conflict(ApiResponse<string>.Fail(error));

        if (updatedId == 0)
            return BadRequest(ApiResponse<string>.Fail("Failed to update company admin user."));

        return Ok(ApiResponse<int>.Ok(updatedId, "Company Admin user updated successfully."));
    }

    /// <summary>Impersonate the top Company Admin user for a company</summary>
    [HttpPost("impersonate")]
    public async Task<IActionResult> Impersonate(int companyId)
    {
        var result = await _authSvc.ImpersonateAsync(companyId);
        if (result == null)
            return BadRequest(ApiResponse<string>.Fail("Failed to impersonate. No active admin found or company is inactive."));

        return Ok(ApiResponse<CompanyAdminLoginResponseDto>.Ok(result, "Impersonation successful."));
    }
}
