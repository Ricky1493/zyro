using CRMCommerce.MODEL.DTOs.Deals;

namespace CRMCommerce.DAL.Interfaces
{
    public interface ICrmDealsRepositories
    {
        // Pipelines
        Task<List<PipelineDto>> GetPipelinesAsync(int companyId);
        Task<PipelineDto?> GetPipelineByIdAsync(int companyId, int pipelineId);
        Task<int> SavePipelineAsync(int companyId, SavePipelineRequest req, int pipelineId = 0);
        Task<bool> DeletePipelineAsync(int companyId, int pipelineId);

        // Deals
        Task<DealKanbanBoardDto> GetKanbanBoardAsync(int companyId, int pipelineId, int? dealOwnerId = null, string? search = null);
        Task<(List<DealDto> Items, int TotalCount)> GetDealsListAsync(int companyId, int pipelineId, int? stageId, string? status, int? dealOwnerId, string? search, int page, int pageSize);
        Task<DealDto?> GetDealByIdAsync(int companyId, int dealId);
        Task<int> CreateDealAsync(int companyId, CreateDealRequest req, int createdBy);
        Task<bool> UpdateDealAsync(int companyId, int dealId, UpdateDealRequest req, int updatedBy);
        Task<bool> MoveDealStageAsync(int companyId, int dealId, MoveDealStageRequest req, int changedBy);
        Task<bool> DeleteDealAsync(int companyId, int dealId);

        // Lead to Deal Conversion
        Task<ConvertLeadToDealResponse> ConvertLeadToAccountDealAsync(int companyId, ConvertLeadToDealRequest req, int userId);

        // Forecasting
        Task<DealForecastSummaryDto> GetDealForecastAsync(int companyId, string? periodKey = null);

        // Account Contacts
        Task<List<AccountContactDto>> GetAccountContactsAsync(int companyId, int customerId);
        Task<int> SaveAccountContactAsync(int companyId, SaveAccountContactRequest req, int contactId = 0);
        Task<bool> DeleteAccountContactAsync(int companyId, int contactId);

        // Deal Products
        Task<List<DealProductDto>> GetDealProductsAsync(int companyId, int dealId);
        Task<int> SaveDealProductAsync(int companyId, int dealId, DealProductDto req);
        Task<bool> DeleteDealProductAsync(int companyId, int rowId);

        // Advance Payments, Adjustments, Settlements & Financial Summary
        Task<DealFinancialSummaryDto> GetDealFinancialSummaryAsync(int companyId, int dealId);
        Task<List<CrmAdvancePaymentDto>> GetAllAdvancePaymentsAsync(int companyId, string? status = null, string? search = null);
        Task<List<CrmInvoicePaymentListDto>> GetAllDealInvoicePaymentsAsync(int companyId, string? status = null, string? search = null);
        Task<(int Id, string Error)> RecordAdvancePaymentAsync(int companyId, int dealId, RecordAdvancePaymentRequest req, int userId);
        Task<(bool Ok, string Error)> VerifyAdvancePaymentAsync(int companyId, int advanceId, VerifyAdvancePaymentRequest req, int userId);
        Task<(bool Ok, string Error)> VerifyInvoicePaymentAsync(int companyId, int paymentId, VerifyAdvancePaymentRequest req, int userId);
        Task<(bool Ok, string Error)> AdjustAdvanceAgainstInvoiceAsync(int companyId, int advanceId, AdjustAdvanceRequest req, int userId);
        Task<(bool Ok, string Error)> ReverseOrRefundPaymentAsync(int companyId, int dealId, int paymentId, ReversePaymentRequest req, int userId);
    }
}
