using System.Data;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Dashboard;

namespace CRMCommerce.DAL.Repositories;

public class DashboardRepository : IDashboardRepository
{
    private readonly string _connectionString;
    public DashboardRepository(string connectionString) => _connectionString = connectionString;
    private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

    public async Task<DashboardStatsDto> GetStatsAsync()
    {
        using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<DashboardStatsDto>(
            "sp_GetDashboardStats", commandType: CommandType.StoredProcedure)
            ?? new DashboardStatsDto();
    }

    public async Task<List<ChartDataPointDto>> GetCompanyGrowthAsync()
    {
        using var conn = CreateConnection();
        return (await conn.QueryAsync<ChartDataPointDto>(
            "sp_GetCompanyGrowth", commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<List<ChartDataPointDto>> GetMonthlyLeadsAsync()
    {
        using var conn = CreateConnection();
        return (await conn.QueryAsync<ChartDataPointDto>(
            "sp_GetMonthlyLeads", commandType: CommandType.StoredProcedure)).ToList();
    }

    public async Task<List<ChartDataPointDto>> GetMonthlyOrdersAsync()
    {
        using var conn = CreateConnection();
        return (await conn.QueryAsync<ChartDataPointDto>(
            "sp_GetMonthlyOrders", commandType: CommandType.StoredProcedure)).ToList();
    }
}
