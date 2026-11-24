using System;

namespace CRMCommerce.MODEL.DTOs
{
    // Payment Gateway DTOs
    public class PaymentGatewayDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string GatewayName { get; set; } = string.Empty;
        public string? MerchantId { get; set; }
        public string? ApiKey { get; set; }
        public string? ApiSecret { get; set; }
        public string? WebhookUrl { get; set; }
        public string Environment { get; set; } = "sandbox";
        public int Priority { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SavePaymentGatewayDto
    {
        public string GatewayName { get; set; } = string.Empty;
        public string? MerchantId { get; set; }
        public string? ApiKey { get; set; }
        public string? ApiSecret { get; set; }
        public string? WebhookUrl { get; set; }
        public string Environment { get; set; } = "sandbox";
        public int Priority { get; set; }
        public bool IsActive { get; set; }
    }

    // Email Settings DTOs
    public class EmailSettingsDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        // API credentials are only returned for Super Admin, or we can omit them.
        public string? ApiUsername { get; set; }
        public string? ApiPassword { get; set; }
        public string? BaseUrl { get; set; }
        public string? SenderId { get; set; }
        public string? DisplayName { get; set; }
        public string? ReplyToEmail { get; set; }
        public bool EmailEnabled { get; set; }
    }

    public class SaveEmailSettingsDto
    {
        public string? ApiUsername { get; set; }
        public string? ApiPassword { get; set; }
        public string? BaseUrl { get; set; }
        public string? SenderId { get; set; }
        public string? DisplayName { get; set; }
        public string? ReplyToEmail { get; set; }
        public bool EmailEnabled { get; set; }
    }

    // Social Media Links DTOs
    public class SocialMediaLinkDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string Platform { get; set; } = string.Empty;
        public string Url { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }

    public class SaveSocialMediaLinkDto
    {
        public string Platform { get; set; } = string.Empty;
        public string Url { get; set; } = string.Empty;
        public bool IsActive { get; set; }
    }
}
