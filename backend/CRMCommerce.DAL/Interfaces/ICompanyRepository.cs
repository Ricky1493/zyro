using CRMCommerce.MODEL.DTOs;
using CRMCommerce.MODEL.DTOs.Company;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace CRMCommerce.DAL.Interfaces;

public interface ICompanyRepository
{
    Task<(List<CompanyDto> Items, int TotalCount)> GetAllAsync(string? search, string? status, int page, int pageSize);
    Task<CompanyDto?> GetByIdAsync(int id);
    Task<int> SaveAsync(CreateCompanyDto dto);
    Task SetStatusAsync(int id, string status);

    // Email Settings
    Task<CompanyEmailSettingDto?> GetCompanyEmailSettingAsync(int companyId);
    Task<int> SaveCompanyEmailSettingAsync(CompanyEmailSettingDto dto);
}
