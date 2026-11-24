using System;
using System.Threading.Tasks;
using MySql.Data.MySqlClient;

class TestConn
{
    static async Task Main()
    {
        string[] modes = { "None", "Preferred", "Required" };
        foreach (var mode in modes)
        {
            try
            {
                Console.WriteLine($"Testing SslMode={mode}...");
                var csb = new MySqlConnectionStringBuilder
                {
                    Server = "50.7.144.138",
                    Port = 3306,
                    Database = "admin_zyro",
                    UserID = "zyro_us777",
                    Password = "AdDsFn5_^6r4cubh",
                    SslMode = Enum.Parse<MySqlSslMode>(mode),
                    ConnectionTimeout = 10,
                    Pooling = false
                };
                using var conn = new MySqlConnection(csb.ConnectionString);
                await conn.OpenAsync();
                Console.WriteLine($"SUCCESS with SslMode={mode}!");
                using var cmd = new MySqlCommand("SELECT 1", conn);
                var val = await cmd.ExecuteScalarAsync();
                Console.WriteLine($"Result: {val}");
                return;
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Failed with SslMode={mode}: {ex.Message}");
            }
        }
    }
}
