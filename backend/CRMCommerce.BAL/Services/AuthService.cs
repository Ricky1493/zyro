using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Helpers;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Auth;
using Microsoft.Extensions.Configuration;

namespace CRMCommerce.BAL.Services;

public class AuthService : IAuthService
{
    private readonly IAuthRepository _authRepo;
    private readonly JwtHelper _jwtHelper;

    public AuthService(IAuthRepository authRepo, IConfiguration config)
    {
        _authRepo = authRepo;
        _jwtHelper = new JwtHelper(
            config["Jwt:SecretKey"] ?? throw new InvalidOperationException("JWT SecretKey not configured"),
            config["Jwt:Issuer"] ?? AppConstants.JwtIssuer,
            config["Jwt:Audience"] ?? AppConstants.JwtAudience
        );
    }

    public async Task<LoginResponseDto?> LoginAsync(LoginRequestDto dto)
    {
        var admin = await _authRepo.GetByEmailAsync(dto.Email);
        if (admin == null || !admin.IsActive) return null;
        if (!PasswordHelper.VerifyPassword(dto.Password, admin.PasswordHash)) return null;

        var accessToken  = _jwtHelper.GenerateAccessToken(admin.Id, admin.Email, admin.FullName);
        var refreshToken = _jwtHelper.GenerateRefreshToken();
        var expiry       = DateTime.UtcNow.AddDays(AppConstants.RefreshTokenExpiryDays);

        await _authRepo.SaveRefreshTokenAsync(admin.Id, refreshToken, expiry);
        await _authRepo.UpdateLastLoginAsync(admin.Id);

        return new LoginResponseDto
        {
            Id               = admin.Id,
            FullName         = admin.FullName,
            Email            = admin.Email,
            AccessToken      = accessToken,
            RefreshToken     = refreshToken,
            AccessTokenExpiry = DateTime.UtcNow.AddMinutes(AppConstants.AccessTokenExpiryMinutes)
        };
    }

    public async Task<LoginResponseDto?> RefreshTokenAsync(string refreshToken)
    {
        var tokenData = await _authRepo.GetRefreshTokenAsync(refreshToken);
        if (tokenData == null) return null;

        var (adminId, email, fullName, isActive, isRevoked, expiresAt) = tokenData.Value;

        if (isRevoked || !isActive || expiresAt < DateTime.UtcNow) return null;

        await _authRepo.RevokeRefreshTokenAsync(refreshToken);

        var newAccessToken  = _jwtHelper.GenerateAccessToken(adminId, email, fullName);
        var newRefreshToken = _jwtHelper.GenerateRefreshToken();
        var expiry          = DateTime.UtcNow.AddDays(AppConstants.RefreshTokenExpiryDays);

        await _authRepo.SaveRefreshTokenAsync(adminId, newRefreshToken, expiry);

        return new LoginResponseDto
        {
            Id               = adminId,
            FullName         = fullName,
            Email            = email,
            AccessToken      = newAccessToken,
            RefreshToken     = newRefreshToken,
            AccessTokenExpiry = DateTime.UtcNow.AddMinutes(AppConstants.AccessTokenExpiryMinutes)
        };
    }

    public async Task LogoutAsync(int adminId)
    {
        await _authRepo.RevokeAllTokensForAdminAsync(adminId);
    }

    public async Task<bool> ForgotPasswordAsync(string email)
    {
        var admin = await _authRepo.GetByEmailAsync(email);
        if (admin == null) return false;

        // TODO: Integrate SMTP email provider. For now, log a reset link.
        Console.WriteLine($"[ForgotPassword] Reset link sent to: {admin.Email}");
        return true;
    }
}
