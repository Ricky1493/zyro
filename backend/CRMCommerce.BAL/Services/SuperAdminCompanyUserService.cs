using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Helpers;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.BAL.Services;

public class SuperAdminCompanyUserService : ISuperAdminCompanyUserService
{
    private readonly ISuperAdminCompanyUserRepository _repo;

    public SuperAdminCompanyUserService(ISuperAdminCompanyUserRepository repo)
        => _repo = repo;

    public async Task<(int NewId, string Error)> CreateFirstCompanyAdminAsync(
        int companyId, CreateFirstCompanyAdminDto dto)
    {
        var passwordHash = PasswordHelper.HashPassword(dto.Password);
        return await _repo.CreateFirstCompanyAdminAsync(companyId, dto, passwordHash);
    }

    public async Task<(int UpdatedId, string Error)> UpdateCompanyAdminAsync(
        int userId, int companyId, UpdateCompanyAdminDto dto)
    {
        string? passwordHash = string.IsNullOrWhiteSpace(dto.Password) ? null : PasswordHelper.HashPassword(dto.Password);
        return await _repo.UpdateCompanyAdminAsync(userId, companyId, dto, passwordHash);
    }

    public Task<CompanyAdminUserDto?> GetCompanyAdminUserAsync(int companyId)
        => _repo.GetCompanyAdminUserAsync(companyId);

    public Task<CompanyAdminStatusDto> GetCompanyAdminStatusAsync(int companyId)
        => _repo.GetCompanyAdminStatusAsync(companyId);
}
