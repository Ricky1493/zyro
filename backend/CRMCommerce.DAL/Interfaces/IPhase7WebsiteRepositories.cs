using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IPhase7WebsiteRepositories
    {
        // Payment Gateways
        Task<IEnumerable<PaymentGatewayDto>> GetPaymentGatewaysAsync(int companyId);
        Task<(int Id, string Error)> SavePaymentGatewayAsync(int companyId, int id, SavePaymentGatewayDto dto);
        Task<string> DeletePaymentGatewayAsync(int companyId, int id);
        
        // Email Settings
        Task<EmailSettingsDto?> GetEmailSettingsAsync(int companyId);
        Task<(int Id, string Error)> SaveEmailSettingsAsync(int companyId, SaveEmailSettingsDto dto);
        
        // Social Media Links
        Task<IEnumerable<SocialMediaLinkDto>> GetSocialMediaLinksAsync(int companyId);
        Task<(int Id, string Error)> SaveSocialMediaLinkAsync(int companyId, int id, SaveSocialMediaLinkDto dto);
        Task<string> DeleteSocialMediaLinkAsync(int companyId, int id);
    }
}
