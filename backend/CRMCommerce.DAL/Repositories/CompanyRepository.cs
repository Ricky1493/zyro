using System.Data;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Company;

namespace CRMCommerce.DAL.Repositories;

public class CompanyRepository : ICompanyRepository
{
    private readonly string _connectionString;
    public CompanyRepository(string connectionString) => _connectionString = connectionString;
    private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

    public async Task<(List<CompanyDto> Items, int TotalCount)> GetAllAsync(
        string? search, string? status, int page, int pageSize)
    {
        using var conn = CreateConnection();
        var p = new DynamicParameters();
        p.Add("p_search", search);
        p.Add("p_status", status);
        p.Add("p_page", page);
        p.Add("p_page_size", pageSize);
        p.Add("p_total_count", dbType: DbType.Int32, direction: ParameterDirection.Output);

        var items = (await conn.QueryAsync<CompanyDto>(
            "sp_GetAllCompanies", p, commandType: CommandType.StoredProcedure)).ToList();

        var totalCount = p.Get<int>("p_total_count");
        return (items, totalCount);
    }

    public async Task<CompanyDto?> GetByIdAsync(int id)
    {
        using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<CompanyDto>(
            "sp_GetCompanyById", new { p_id = id }, commandType: CommandType.StoredProcedure);
    }

    public async Task<int> SaveAsync(CreateCompanyDto dto)
    {
        using var conn = CreateConnection();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_SaveCompany",
            new
            {
                p_id             = dto.Id,
                p_company_name   = dto.CompanyName,
                p_company_code   = dto.CompanyCode,
                p_contact_person = dto.ContactPerson,
                p_email          = dto.Email,
                p_mobile         = dto.Mobile,
                p_address        = dto.Address,
                p_logo_url       = dto.LogoUrl,
                p_theme_color    = dto.ThemeColor,
                p_website_url    = dto.WebsiteUrl,
                p_status         = dto.Status
            },
            commandType: CommandType.StoredProcedure);
        return (int)(result?.new_id ?? 0);
    }

    public async Task SetStatusAsync(int id, string status)
    {
        using var conn = CreateConnection();
        await conn.ExecuteAsync(
            "sp_SetCompanyStatus",
            new { p_id = id, p_status = status },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto?> GetCompanyEmailSettingAsync(int companyId)
    {
        using var conn = CreateConnection();
        var sql = "SELECT * FROM CompanyEmailSettings WHERE CompanyId = @CompanyId";
        return await conn.QueryFirstOrDefaultAsync<CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto>(sql, new { CompanyId = companyId });
    }

    public async Task<int> SaveCompanyEmailSettingAsync(CRMCommerce.MODEL.DTOs.CompanyEmailSettingDto dto)
    {
        using var conn = CreateConnection();
        var existing = await conn.QueryFirstOrDefaultAsync<int>("SELECT CompanyEmailSettingId FROM CompanyEmailSettings WHERE CompanyId = @CompanyId", new { CompanyId = dto.CompanyId });
        
        if (existing > 0)
        {
            var sql = @"UPDATE CompanyEmailSettings 
                        SET ProviderName = @ProviderName, ProviderType = @ProviderType, 
                            ApiUrl = @ApiUrl, ApiUsername = @ApiUsername, ApiPassword = @ApiPassword, 
                            SMTPHost = @SMTPHost, SMTPPort = @SMTPPort, EnableSSL = @EnableSSL, 
                            SenderId = @SenderId, FromName = @FromName, FromEmail = @FromEmail, 
                            ReplyToEmail = @ReplyToEmail, IsActive = @IsActive 
                        WHERE CompanyId = @CompanyId";
            await conn.ExecuteAsync(sql, dto);
            return existing;
        }
        else
        {
            var sql = @"INSERT INTO CompanyEmailSettings 
                        (CompanyId, ProviderName, ProviderType, ApiUrl, ApiUsername, ApiPassword, 
                         SMTPHost, SMTPPort, EnableSSL, SenderId, FromName, FromEmail, ReplyToEmail, IsActive) 
                        VALUES 
                        (@CompanyId, @ProviderName, @ProviderType, @ApiUrl, @ApiUsername, @ApiPassword, 
                         @SMTPHost, @SMTPPort, @EnableSSL, @SenderId, @FromName, @FromEmail, @ReplyToEmail, @IsActive);
                        SELECT LAST_INSERT_ID();";
            return await conn.QuerySingleAsync<int>(sql, dto);
        }
    }
}
