using System.Security.Claims;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService authService)
    {
        _authService = authService;
    }

    /// <summary>Super Admin Login</summary>
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequestDto dto)
    {
        var result = await _authService.LoginAsync(dto);
        if (result == null)
            return Unauthorized(ApiResponse<string>.Fail("Invalid email or password."));

        return Ok(ApiResponse<LoginResponseDto>.Ok(result, "Login successful."));
    }

    /// <summary>Refresh Access Token</summary>
    [HttpPost("refresh-token")]
    public async Task<IActionResult> RefreshToken([FromBody] RefreshTokenRequestDto dto)
    {
        var result = await _authService.RefreshTokenAsync(dto.RefreshToken);
        if (result == null)
            return Unauthorized(ApiResponse<string>.Fail("Invalid or expired refresh token."));

        return Ok(ApiResponse<LoginResponseDto>.Ok(result, "Token refreshed."));
    }

    /// <summary>Logout — revoke all refresh tokens</summary>
    [HttpPost("logout")]
    [Authorize(Roles = "SuperAdmin")]
    public async Task<IActionResult> Logout()
    {
        var adminId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        await _authService.LogoutAsync(adminId);
        return Ok(ApiResponse<string>.Ok("Logged out successfully.", "Logout successful."));
    }

    /// <summary>Forgot Password — sends reset link (log-only in dev)</summary>
    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordDto dto)
    {
        var result = await _authService.ForgotPasswordAsync(dto.Email);
        // Always return success to prevent email enumeration
        return Ok(ApiResponse<string>.Ok("If the email exists, a reset link has been sent."));
    }
}
