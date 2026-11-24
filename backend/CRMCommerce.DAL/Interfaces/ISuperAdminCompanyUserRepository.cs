using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.DAL.Interfaces;

public interface ISuperAdminCompanyUserRepository
{
    Task<(int NewId, string Error)> CreateFirstCompanyAdminAsync(int companyId, CreateFirstCompanyAdminDto dto, string passwordHash);
    Task<(int UpdatedId, string Error)> UpdateCompanyAdminAsync(int userId, int companyId, UpdateCompanyAdminDto dto, string? passwordHash);
    Task<CompanyAdminUserDto?>     GetCompanyAdminUserAsync(int companyId);
    Task<CompanyAdminStatusDto>    GetCompanyAdminStatusAsync(int companyId);
}
