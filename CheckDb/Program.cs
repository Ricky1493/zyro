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
                // MySqlScript can execute multiple statements including DELIMITER
                string script = File.ReadAllText(@"e:\W2WW\Projects\Zyro\database\02_stored_procedures.sql");
                using (MySqlConnection conn = new MySqlConnection(connectionString))
                {
                    conn.Open();
                    MySqlScript mySqlScript = new MySqlScript(conn, script);
                    mySqlScript.Execute();
                    Console.WriteLine("Updated stored procedures successfully.");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine("Error: " + ex.Message);
            }
        }
    }
}
