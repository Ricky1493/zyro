using CRMCommerce.MODEL.DTOs.Deals;

namespace CRMCommerce.DAL.Interfaces
{
    public interface ICrmCpqRepositories
    {
        Task<(List<QuotationDto> Items, int TotalCount)> GetQuotationsAsync(int companyId, int? dealId, int? customerId, int? leadId, string? status, string? search, int page, int pageSize);
        Task<QuotationDto?> GetQuotationByIdAsync(int companyId, int quoteId);
        Task<List<QuotationDto>> GetQuotationRevisionsAsync(int companyId, string quoteNumber);
        Task<PublicQuotationDto?> GetQuotationByPublicTokenAsync(string publicToken);
        Task<int> CreateQuotationAsync(int companyId, CreateQuotationRequest req, int createdBy);
        Task<int> ReviseQuotationAsync(int companyId, int parentQuoteId, ReviseQuotationRequest req, int createdBy);
        Task<bool> UpdateQuotationStatusAsync(int companyId, int quoteId, UpdateQuotationStatusRequest req, int userId);
        Task<AcceptQuotationResponse> AcceptQuotationPublicAsync(string publicToken, AcceptQuotationRequest req);
    }
}
