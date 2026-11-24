#nullable disable
using System;

namespace CRMCommerce.MODEL.DTOs
{
    public class CompanyEmailSettingDto
    {
        public int CompanyEmailSettingId { get; set; }
        public int CompanyId { get; set; }

        public string ProviderName { get; set; }
        public string ProviderType { get; set; }
        
        public string ApiUrl { get; set; }
        public string ApiUsername { get; set; }
        public string ApiPassword { get; set; }
        
        public string SMTPHost { get; set; }
        public int? SMTPPort { get; set; }
        public bool EnableSSL { get; set; }

        public string SenderId { get; set; }
        public string FromName { get; set; }
        public string FromEmail { get; set; }
        public string ReplyToEmail { get; set; }

        public bool IsActive { get; set; }
    }
}
