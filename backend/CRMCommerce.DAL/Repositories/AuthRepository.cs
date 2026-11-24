using System.Data;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.Entities;

namespace CRMCommerce.DAL.Repositories;

public class AuthRepository : IAuthRepository
{
    private readonly string _connectionString;

    public AuthRepository(string connectionString)
    {
        _connectionString = connectionString;
    }

    private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

    public async Task<SuperAdmin?> GetByEmailAsync(string email)
    {
        using var conn = CreateConnection();
        return await conn.QueryFirstOrDefaultAsync<SuperAdmin>(
            "sp_SuperAdmin_Login",
            new { p_email = email },
            commandType: CommandType.StoredProcedure);
    }

    public async Task UpdateLastLoginAsync(int id)
    {
        using var conn = CreateConnection();
        await conn.ExecuteAsync(
            "sp_SuperAdmin_UpdateLastLogin",
            new { p_id = id },
            commandType: CommandType.StoredProcedure);
    }

    public async Task SaveRefreshTokenAsync(int adminId, string token, DateTime expiresAt)
    {
        using var conn = CreateConnection();
        await conn.ExecuteAsync(
            "sp_SaveRefreshToken",
            new { p_admin_id = adminId, p_token = token, p_expires_at = expiresAt },
            commandType: CommandType.StoredProcedure);
    }

    public async Task<(int AdminId, string Email, string FullName, bool IsActive, bool IsRevoked, DateTime ExpiresAt)?>
        GetRefreshTokenAsync(string token)
    {
        using var conn = CreateConnection();
        var result = await conn.QueryFirstOrDefaultAsync(
            "sp_GetRefreshToken",
            new { p_token = token },
            commandType: CommandType.StoredProcedure);

        if (result == null) return null;

        return (
            (int)result.admin_id,
            (string)result.email,
            (string)result.full_name,
            (bool)result.is_active,
            (bool)result.is_revoked,
            (DateTime)result.expires_at
        );
    }

    public async Task RevokeRefreshTokenAsync(string token)
    {
        using var conn = CreateConnection();
        await conn.ExecuteAsync(
            "sp_RevokeRefreshToken",
            new { p_token = token },
            commandType: CommandType.StoredProcedure);
    }

    public async Task RevokeAllTokensForAdminAsync(int adminId)
    {
        using var conn = CreateConnection();
        await conn.ExecuteAsync(
            "sp_RevokeAllTokensForAdmin",
            new { p_admin_id = adminId },
            commandType: CommandType.StoredProcedure);
    }
}
