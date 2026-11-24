using BCrypt.Net;

namespace CRMCommerce.COMMON.Helpers;

public static class PasswordHelper
{
    public static string HashPassword(string password) =>
        BCrypt.Net.BCrypt.HashPassword(password, workFactor: 12);

    public static bool VerifyPassword(string? password, string? hash) =>
        !string.IsNullOrEmpty(password) && !string.IsNullOrEmpty(hash) && BCrypt.Net.BCrypt.Verify(password, hash);
}
