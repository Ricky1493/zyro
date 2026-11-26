using System;
using System.IO;
using MySql.Data.MySqlClient;

namespace CheckDb
{
    class Program
    {
        static void Main(string[] args)
        {
            string connectionString = "Server=50.7.144.138;Port=3306;Database=admin_zyro;User=zyro_us777;Password=AdDsFn5_^6r4cubh;CharSet=utf8mb4;";
            try
            {
                using var conn = new MySqlConnection(connectionString);
                conn.Open();

                if (args.Length > 0)
                {
                    if (args[0] == "--file" && args.Length > 1)
                    {
                        string path = args[1];
                        string scriptText = File.ReadAllText(path);
                        var script = new MySqlScript(conn, scriptText);
                        int count = script.Execute();
                        Console.WriteLine($"Executed SQL file {path} successfully. Statements executed: {count}");
                        return;
                    }

                    string sql = string.Join(" ", args);
                    using var cmd = new MySqlCommand(sql, conn);
                    using var reader = cmd.ExecuteReader();
                    while (reader.Read())
                    {
                        for (int i = 0; i < reader.FieldCount; i++)
                        {
                            Console.Write($"{reader.GetName(i)}: {reader[i]} | ");
                        }
                        Console.WriteLine();
                    }
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error: " + ex.Message);
            }
        }
    }
}
