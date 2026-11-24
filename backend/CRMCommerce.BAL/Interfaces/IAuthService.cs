using CRMCommerce.MODEL.DTOs.Auth;

namespace CRMCommerce.BAL.Interfaces;

public interface IAuthService
{
    Task<LoginResponseDto?> LoginAsync(LoginRequestDto dto);
    Task<LoginResponseDto?> RefreshTokenAsync(string refreshToken);
    Task LogoutAsync(int adminId);
    Task<bool> ForgotPasswordAsync(string email);
}
