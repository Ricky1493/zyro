using CRMCommerce.MODEL.Entities;

namespace CRMCommerce.DAL.Interfaces;

public interface IAuthRepository
{
    Task<SuperAdmin?> GetByEmailAsync(string email);
    Task UpdateLastLoginAsync(int id);
    Task SaveRefreshTokenAsync(int adminId, string token, DateTime expiresAt);
    Task<(int AdminId, string Email, string FullName, bool IsActive, bool IsRevoked, DateTime ExpiresAt)?>
        GetRefreshTokenAsync(string token);
    Task RevokeRefreshTokenAsync(string token);
    Task RevokeAllTokensForAdminAsync(int adminId);
}
