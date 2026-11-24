using System;
using System.Threading.Tasks;
using CRMCommerce.DAL.Repositories;
using CRMCommerce.MODEL.DTOs.Cms;
using Microsoft.Extensions.Configuration;

class Program {
    static async Task Main() {
        var repo = new CmsRepositories("Server=50.7.144.138;Database=admin_zyro;Uid=zyro_us777;Pwd=AdDsFn5_^6r4cubh;");
        var dto = new FooterSettingsDto { FooterDescription = "Test" };
        try {
            await repo.SaveFooterSettingsAsync(3, dto);
            Console.WriteLine("Success");
        } catch (Exception ex) {
            Console.WriteLine("Error: " + ex.Message);
        }
    }
}
