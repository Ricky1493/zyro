using System;
using System.Data;
using System.IO;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Dapper;
using MySql.Data.MySqlClient;

namespace DbMigrator
{
    class Program
    {
        static async Task Main(string[] args)
        {
            string connectionString = "Server=50.7.144.138;Port=3306;Database=admin_zyro;User=zyro_us777;Password=AdDsFn5_^6r4cubh;CharSet=utf8mb4;AllowUserVariables=true;";
            using var conn = new MySqlConnection(connectionString);
            await conn.OpenAsync();

            if (args.Length > 0)
            {
                string input = args[0];
                string sql = File.Exists(input) ? await File.ReadAllTextAsync(input) : input;
                Console.WriteLine($"Running migration from {(File.Exists(input) ? input : "inline SQL")}...");

                // Split by $$
                var statements = sql.Split(new[] { "$$" }, StringSplitOptions.RemoveEmptyEntries);
                int count = 0;
                foreach (var stmt in statements)
                {
                    var clean = stmt.Trim();
                    if (string.IsNullOrWhiteSpace(clean)) continue;
                    try
                    {
                        using var cmd = new MySqlCommand(clean, conn);
                        cmd.CommandTimeout = 120;
                        if (clean.StartsWith("SELECT", StringComparison.OrdinalIgnoreCase) ||
                            clean.StartsWith("SHOW", StringComparison.OrdinalIgnoreCase) ||
                            clean.StartsWith("DESCRIBE", StringComparison.OrdinalIgnoreCase) ||
                            clean.StartsWith("CALL", StringComparison.OrdinalIgnoreCase))
                        {
                            using var reader = await cmd.ExecuteReaderAsync();
                            do
                            {
                                var colNames = new List<string>();
                                for (int i = 0; i < reader.FieldCount; i++) colNames.Add(reader.GetName(i));
                                Console.WriteLine(string.Join(" | ", colNames));
                                Console.WriteLine(new string('-', 80));
                                while (await reader.ReadAsync())
                                {
                                    var values = new object[reader.FieldCount];
                                    reader.GetValues(values);
                                    Console.WriteLine(string.Join(" | ", values.Select(v => v?.ToString() ?? "NULL")));
                                }
                                Console.WriteLine();
                            } while (await reader.NextResultAsync());
                        }
                        else
                        {
                            await cmd.ExecuteNonQueryAsync();
                        }
                        count++;
                    }
                    catch (Exception ex)
                    {
                        Console.WriteLine($"Error on statement {count + 1}: {ex.Message}");
                        Console.WriteLine($"Snippet: {clean.Substring(0, Math.Min(150, clean.Length))}...");
                        return;
                    }
                }
                Console.WriteLine($"All {count} statements executed successfully!");
            }
        }
    }
}
