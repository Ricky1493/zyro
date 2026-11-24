using System;
using System.Net;
using System.Net.Http;
using System.Text;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Way2WebWorldEmailService : IEmailService
    {
        private readonly HttpClient _httpClient;
        private readonly ICompanyRepository _companyRepo;

        public Way2WebWorldEmailService(HttpClient httpClient, ICompanyRepository companyRepo)
        {
            _httpClient = httpClient;
            _companyRepo = companyRepo;
        }

        public async Task<EmailResponse> SendEmailAsync(int companyId, EmailRequest request)
        {
            try
            {
                var settings = await _companyRepo.GetCompanyEmailSettingAsync(companyId);

                if (settings == null || !settings.IsActive)
                {
                    return new EmailResponse { Success = false, Message = "Email service is not enabled for this company." };
                }

                if (settings.ProviderName == "Way2Web API")
                {
                    return await SendViaWay2WebApi(settings, request);
                }
                else if (settings.ProviderType == "SMTP")
                {
                    return await SendViaSmtp(settings, request);
                }
                else
                {
                    return new EmailResponse { Success = false, Message = $"Provider {settings.ProviderName} not supported yet." };
                }
            }
            catch (Exception ex)
            {
                return new EmailResponse { Success = false, Message = $"Error sending email: {ex.Message}" };
            }
        }

        private async Task<EmailResponse> SendViaWay2WebApi(CompanyEmailSettingDto settings, EmailRequest request)
        {
            ServicePointManager.SecurityProtocol = SecurityProtocolType.Tls12;
            
            var senderId = string.IsNullOrEmpty(settings.SenderId) ? "1" : settings.SenderId;
            var toMails = request.ToEmail;
            var subject = request.Subject;
            var htmlBody = request.Body;
            var attachments = "";

            var url = settings.ApiUrl;
            if (string.IsNullOrEmpty(url)) 
            {
                return new EmailResponse { Success = false, Message = "API URL is missing in the database configuration." };
            }

            var param = $"apiusername={WebUtility.UrlEncode(settings.ApiUsername ?? "")}" +
                        $"&apipassword={WebUtility.UrlEncode(settings.ApiPassword ?? "")}" +
                        $"&senderid={WebUtility.UrlEncode(senderId)}" +
                        $"&tomails={WebUtility.UrlEncode(toMails)}" +
                        $"&ccmails=" +
                        $"&bccmails=" +
                        $"&subject={WebUtility.UrlEncode(subject)}" +
                        $"&htmlbody={WebUtility.UrlEncode(htmlBody)}" +
                        $"&attachments={WebUtility.UrlEncode(attachments)}";

            var content = new StringContent(param, Encoding.UTF8, "application/x-www-form-urlencoded");
            
            var response = await _httpClient.PostAsync(url, content);
            response.EnsureSuccessStatusCode();
            
            var responseString = await response.Content.ReadAsStringAsync();

            return new EmailResponse { Success = true, Message = "Email sent via Way2Web API. Response: " + responseString };
        }

        private async Task<EmailResponse> SendViaSmtp(CompanyEmailSettingDto settings, EmailRequest request)
        {
            var email = new System.Net.Mail.MailMessage();
            email.From = new System.Net.Mail.MailAddress(settings.FromEmail, settings.FromName ?? "No Reply");
            email.To.Add(new System.Net.Mail.MailAddress(request.ToEmail));
            email.Subject = request.Subject;

            if (!string.IsNullOrEmpty(settings.ReplyToEmail))
            {
                email.ReplyToList.Add(new System.Net.Mail.MailAddress(settings.ReplyToEmail));
            }

            email.Body = request.Body;
            email.IsBodyHtml = request.IsHtml;

            using var smtp = new System.Net.Mail.SmtpClient(settings.SMTPHost, settings.SMTPPort ?? 587);
            smtp.EnableSsl = settings.EnableSSL;
            
            if (!string.IsNullOrEmpty(settings.ApiUsername) && !string.IsNullOrEmpty(settings.ApiPassword))
            {
                smtp.Credentials = new System.Net.NetworkCredential(settings.ApiUsername, settings.ApiPassword);
            }
            
            await smtp.SendMailAsync(email);

            return new EmailResponse { Success = true, Message = "Email sent via SMTP." };
        }
    }
}
