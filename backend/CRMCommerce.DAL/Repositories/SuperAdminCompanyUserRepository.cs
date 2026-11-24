using System.Data;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;

namespace CRMCommerce.DAL.Repositories;

public class SuperAdminCompanyUserRepository : ISuperAdminCompanyUserRepository
{
    private readonly string _cs;
    public SuperAdminCompanyUserRepository(string cs) => _cs = cs;
    private IDbConnection Conn() => new MySqlConnection(_cs);

    public async Task<(int NewId, string Error)> CreateFirstCompanyAdminAsync(
        int companyId, CreateFirstCompanyAdminDto dto, string passwordHash)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_SuperAdmin_CreateFirstCompanyAdmin",
            new
            {
                p_company_id    = companyId,
                p_employee_code = dto.EmployeeCode,
                p_first_name    = dto.FirstName,
                p_last_name     = dto.LastName,
                p_mobile        = dto.Mobile,
                p_email         = dto.Email,
                p_password_hash = passwordHash,
                p_department    = dto.Department,
                p_designation   = dto.Designation
            },
            commandType: CommandType.StoredProcedure);

        int newId = (int)(result?.new_id ?? 0);
        string error = (string)(result?.error_message ?? "");
        return (newId, error);
    }

    public async Task<(int UpdatedId, string Error)> UpdateCompanyAdminAsync(
        int userId, int companyId, UpdateCompanyAdminDto dto, string? passwordHash)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_SuperAdmin_UpdateCompanyAdmin",
            new
            {
                p_user_id       = userId,
                p_company_id    = companyId,
                p_employee_code = dto.EmployeeCode,
                p_first_name    = dto.FirstName,
                p_last_name     = dto.LastName,
                p_mobile        = dto.Mobile,
                p_email         = dto.Email,
                p_password_hash = passwordHash,
                p_department    = dto.Department,
                p_designation   = dto.Designation
            },
            commandType: CommandType.StoredProcedure);

        int updatedId = (int)(result?.new_id ?? 0);
        string error = (string)(result?.error_message ?? "");
        return (updatedId, error);
    }

    public async Task<CompanyAdminUserDto?> GetCompanyAdminUserAsync(int companyId)
    {
        using var conn = Conn();
        return await conn.QueryFirstOrDefaultAsync<CompanyAdminUserDto>(
            "sp_SuperAdmin_GetCompanyAdminUser",
            new { p_company_id = companyId },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<CompanyAdminStatusDto> GetCompanyAdminStatusAsync(int companyId)
    {
        using var conn = Conn();
        var result = await conn.QueryFirstOrDefaultAsync<CompanyAdminStatusDto>(
            "sp_SuperAdmin_HasCompanyAdmin",
            new { p_company_id = companyId },
            commandType: CommandType.StoredProcedure);
        return result ?? new CompanyAdminStatusDto();
    }
}
