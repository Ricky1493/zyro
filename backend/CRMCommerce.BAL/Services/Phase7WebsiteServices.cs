using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase7WebsiteServices : IPhase7WebsiteServices
    {
        private readonly IPhase7WebsiteRepositories _repo;

        public Phase7WebsiteServices(IPhase7WebsiteRepositories repo)
        {
            _repo = repo;
        }

        public async Task<IEnumerable<PaymentGatewayDto>> GetPaymentGatewaysAsync(int companyId)
        {
            return await _repo.GetPaymentGatewaysAsync(companyId);
        }

        public async Task<(int Id, string Error)> SavePaymentGatewayAsync(int companyId, int id, SavePaymentGatewayDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.GatewayName))
                return (0, "Gateway Name is required.");
            if (string.IsNullOrWhiteSpace(dto.Environment))
                return (0, "Environment is required.");
                
            return await _repo.SavePaymentGatewayAsync(companyId, id, dto);
        }

        public async Task<string> DeletePaymentGatewayAsync(int companyId, int id)
        {
            return await _repo.DeletePaymentGatewayAsync(companyId, id);
        }

        public async Task<EmailSettingsDto?> GetEmailSettingsAsync(int companyId)
        {
            return await _repo.GetEmailSettingsAsync(companyId);
        }

        public async Task<(int Id, string Error)> SaveEmailSettingsAsync(int companyId, SaveEmailSettingsDto dto)
        {
            return await _repo.SaveEmailSettingsAsync(companyId, dto);
        }

        public async Task<IEnumerable<SocialMediaLinkDto>> GetSocialMediaLinksAsync(int companyId)
        {
            return await _repo.GetSocialMediaLinksAsync(companyId);
        }

        public async Task<(int Id, string Error)> SaveSocialMediaLinkAsync(int companyId, int id, SaveSocialMediaLinkDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Platform))
                return (0, "Platform is required.");
            if (string.IsNullOrWhiteSpace(dto.Url))
                return (0, "URL is required.");
                
            return await _repo.SaveSocialMediaLinkAsync(companyId, id, dto);
        }

        public async Task<string> DeleteSocialMediaLinkAsync(int companyId, int id)
        {
            return await _repo.DeleteSocialMediaLinkAsync(companyId, id);
        }
    }
}
