using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.BAL.Interfaces;

public interface ISuperAdminCompanyUserService
{
    Task<(int NewId, string Error)> CreateFirstCompanyAdminAsync(int companyId, CreateFirstCompanyAdminDto dto);
    Task<(int UpdatedId, string Error)> UpdateCompanyAdminAsync(int userId, int companyId, UpdateCompanyAdminDto dto);
    Task<CompanyAdminUserDto?>      GetCompanyAdminUserAsync(int companyId);
    Task<CompanyAdminStatusDto>     GetCompanyAdminStatusAsync(int companyId);
}
