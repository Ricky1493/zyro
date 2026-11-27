using CRMCommerce.MODEL.DTOs.Deals;

namespace CRMCommerce.DAL.Interfaces
{
    public interface ICrmCpqRepositories
    {
        Task<(List<QuotationDto> Items, int TotalCount)> GetQuotationsAsync(int companyId, int? dealId, int? customerId, int? leadId, string? status, string? search, int page, int pageSize, int? ownerUserId = null);
        Task<QuotationDto?> GetQuotationByIdAsync(int companyId, int quoteId);
        Task<List<QuotationDto>> GetQuotationRevisionsAsync(int companyId, string quoteNumber);
        Task<PublicQuotationDto?> GetQuotationByPublicTokenAsync(string publicToken);
        Task<int> CreateQuotationAsync(int companyId, CreateQuotationRequest req, int createdBy);
        Task<int> ReviseQuotationAsync(int companyId, int parentQuoteId, ReviseQuotationRequest req, int createdBy);
        Task<bool> UpdateQuotationStatusAsync(int companyId, int quoteId, UpdateQuotationStatusRequest req, int userId);
        Task<AcceptQuotationResponse> AcceptQuotationPublicAsync(string publicToken, AcceptQuotationRequest req);
        Task<RejectQuotationResponse> RejectQuotationPublicAsync(string publicToken, RejectQuotationRequest req);
        Task<(bool Ok, string Error)> SubmitForReviewAsync(int companyId, int quoteId, int userId);
        Task<(bool Ok, string Error)> ReviewQuotationAsync(int companyId, int quoteId, ReviewQuotationRequest req, int userId, string userName);
        Task<(bool Ok, string Error)> SendQuotationAsync(int companyId, int quoteId, RecordQuotationCommunicationRequest req, int userId);
        Task<(bool Ok, string Error)> RecordCommunicationAsync(int companyId, int quoteId, RecordQuotationCommunicationRequest req, int userId);
        Task<QuotationWorkflowDetailsDto> GetQuotationWorkflowDetailsAsync(int companyId, int quoteId);
    }
}
