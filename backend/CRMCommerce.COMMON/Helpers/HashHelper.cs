using System.Security.Cryptography;
using System.Text;

namespace CRMCommerce.COMMON.Helpers;

public static class HashHelper
{
    public static string ComputeSha256(string input)
    {
        using var sha256 = SHA256.Create();
        byte[] bytes = sha256.ComputeHash(Encoding.UTF8.GetBytes(input));
        var sb = new StringBuilder(bytes.Length * 2);
        foreach (byte b in bytes)
        {
            sb.Append(b.ToString("x2"));
        }
        return sb.ToString();
    }
}
