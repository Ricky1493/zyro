using System.Threading.Tasks;

namespace CRMCommerce.BAL.Interfaces
{
    public class EmailRequest
    {
        public string ToEmail { get; set; } = string.Empty;
        public string Subject { get; set; } = string.Empty;
        public string Body { get; set; } = string.Empty;
        public bool IsHtml { get; set; } = true;
    }

    public class EmailResponse
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
    }

    public interface IEmailService
    {
        Task<EmailResponse> SendEmailAsync(int companyId, EmailRequest request);
    }
}
