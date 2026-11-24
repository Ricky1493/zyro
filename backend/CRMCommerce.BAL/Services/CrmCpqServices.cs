using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Deals;

namespace CRMCommerce.BAL.Services
{
    public class CrmCpqServices : ICrmCpqServices
    {
        private readonly ICrmCpqRepositories _cpqRepo;

        public CrmCpqServices(ICrmCpqRepositories cpqRepo)
        {
            _cpqRepo = cpqRepo;
        }

        public Task<(List<QuotationDto> Items, int TotalCount)> GetQuotationsAsync(int companyId, int? dealId, int? customerId, int? leadId, string? status, string? search, int page, int pageSize) =>
            _cpqRepo.GetQuotationsAsync(companyId, dealId, customerId, leadId, status, search, page, pageSize);

        public Task<QuotationDto?> GetQuotationByIdAsync(int companyId, int quoteId) =>
            _cpqRepo.GetQuotationByIdAsync(companyId, quoteId);

        public Task<List<QuotationDto>> GetQuotationRevisionsAsync(int companyId, string quoteNumber) =>
            _cpqRepo.GetQuotationRevisionsAsync(companyId, quoteNumber);

        public Task<PublicQuotationDto?> GetQuotationByPublicTokenAsync(string publicToken) =>
            _cpqRepo.GetQuotationByPublicTokenAsync(publicToken);

        public Task<int> CreateQuotationAsync(int companyId, CreateQuotationRequest req, int createdBy) =>
            _cpqRepo.CreateQuotationAsync(companyId, req, createdBy);

        public Task<int> ReviseQuotationAsync(int companyId, int parentQuoteId, ReviseQuotationRequest req, int createdBy) =>
            _cpqRepo.ReviseQuotationAsync(companyId, parentQuoteId, req, createdBy);

        public Task<bool> UpdateQuotationStatusAsync(int companyId, int quoteId, UpdateQuotationStatusRequest req, int userId) =>
            _cpqRepo.UpdateQuotationStatusAsync(companyId, quoteId, req, userId);

        public Task<AcceptQuotationResponse> AcceptQuotationPublicAsync(string publicToken, AcceptQuotationRequest req) =>
            _cpqRepo.AcceptQuotationPublicAsync(publicToken, req);
    }
}
