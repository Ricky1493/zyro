using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Deals;

namespace CRMCommerce.BAL.Services
{
    public class CrmDealsServices : ICrmDealsServices
    {
        private readonly ICrmDealsRepositories _dealsRepo;

        public CrmDealsServices(ICrmDealsRepositories dealsRepo)
        {
            _dealsRepo = dealsRepo;
        }

        public Task<List<PipelineDto>> GetPipelinesAsync(int companyId) =>
            _dealsRepo.GetPipelinesAsync(companyId);

        public Task<PipelineDto?> GetPipelineByIdAsync(int companyId, int pipelineId) =>
            _dealsRepo.GetPipelineByIdAsync(companyId, pipelineId);

        public Task<int> SavePipelineAsync(int companyId, SavePipelineRequest req, int pipelineId = 0) =>
            _dealsRepo.SavePipelineAsync(companyId, req, pipelineId);

        public Task<bool> DeletePipelineAsync(int companyId, int pipelineId) =>
            _dealsRepo.DeletePipelineAsync(companyId, pipelineId);

        public Task<DealKanbanBoardDto> GetKanbanBoardAsync(int companyId, int pipelineId, int? dealOwnerId = null, string? search = null) =>
            _dealsRepo.GetKanbanBoardAsync(companyId, pipelineId, dealOwnerId, search);

        public Task<(List<DealDto> Items, int TotalCount)> GetDealsListAsync(int companyId, int pipelineId, int? stageId, string? status, int? dealOwnerId, string? search, int page, int pageSize) =>
            _dealsRepo.GetDealsListAsync(companyId, pipelineId, stageId, status, dealOwnerId, search, page, pageSize);

        public Task<DealDto?> GetDealByIdAsync(int companyId, int dealId) =>
            _dealsRepo.GetDealByIdAsync(companyId, dealId);

        public Task<int> CreateDealAsync(int companyId, CreateDealRequest req, int createdBy) =>
            _dealsRepo.CreateDealAsync(companyId, req, createdBy);

        public Task<bool> UpdateDealAsync(int companyId, int dealId, UpdateDealRequest req, int updatedBy) =>
            _dealsRepo.UpdateDealAsync(companyId, dealId, req, updatedBy);

        public Task<bool> MoveDealStageAsync(int companyId, int dealId, MoveDealStageRequest req, int changedBy) =>
            _dealsRepo.MoveDealStageAsync(companyId, dealId, req, changedBy);

        public Task<bool> DeleteDealAsync(int companyId, int dealId) =>
            _dealsRepo.DeleteDealAsync(companyId, dealId);

        public Task<ConvertLeadToDealResponse> ConvertLeadToAccountDealAsync(int companyId, ConvertLeadToDealRequest req, int userId) =>
            _dealsRepo.ConvertLeadToAccountDealAsync(companyId, req, userId);

        public Task<DealForecastSummaryDto> GetDealForecastAsync(int companyId, string? periodKey = null) =>
            _dealsRepo.GetDealForecastAsync(companyId, periodKey);

        public Task<List<AccountContactDto>> GetAccountContactsAsync(int companyId, int customerId) =>
            _dealsRepo.GetAccountContactsAsync(companyId, customerId);

        public Task<int> SaveAccountContactAsync(int companyId, SaveAccountContactRequest req, int contactId = 0) =>
            _dealsRepo.SaveAccountContactAsync(companyId, req, contactId);

        public Task<bool> DeleteAccountContactAsync(int companyId, int contactId) =>
            _dealsRepo.DeleteAccountContactAsync(companyId, contactId);

        public Task<List<DealProductDto>> GetDealProductsAsync(int companyId, int dealId) =>
            _dealsRepo.GetDealProductsAsync(companyId, dealId);

        public Task<int> SaveDealProductAsync(int companyId, int dealId, DealProductDto req) =>
            _dealsRepo.SaveDealProductAsync(companyId, dealId, req);

        public Task<bool> DeleteDealProductAsync(int companyId, int rowId) =>
            _dealsRepo.DeleteDealProductAsync(companyId, rowId);

        public Task<DealFinancialSummaryDto> GetDealFinancialSummaryAsync(int companyId, int dealId) =>
            _dealsRepo.GetDealFinancialSummaryAsync(companyId, dealId);

        public Task<List<CrmAdvancePaymentDto>> GetAllAdvancePaymentsAsync(int companyId, string? status = null, string? search = null) =>
            _dealsRepo.GetAllAdvancePaymentsAsync(companyId, status, search);

        public Task<List<CrmInvoicePaymentListDto>> GetAllDealInvoicePaymentsAsync(int companyId, string? status = null, string? search = null) =>
            _dealsRepo.GetAllDealInvoicePaymentsAsync(companyId, status, search);

        public Task<(int Id, string Error)> RecordAdvancePaymentAsync(int companyId, int dealId, RecordAdvancePaymentRequest req, int userId) =>
            _dealsRepo.RecordAdvancePaymentAsync(companyId, dealId, req, userId);

        public Task<(bool Ok, string Error)> VerifyAdvancePaymentAsync(int companyId, int advanceId, VerifyAdvancePaymentRequest req, int userId) =>
            _dealsRepo.VerifyAdvancePaymentAsync(companyId, advanceId, req, userId);

        public Task<(bool Ok, string Error)> VerifyInvoicePaymentAsync(int companyId, int paymentId, VerifyAdvancePaymentRequest req, int userId) =>
            _dealsRepo.VerifyInvoicePaymentAsync(companyId, paymentId, req, userId);

        public Task<(bool Ok, string Error)> AdjustAdvanceAgainstInvoiceAsync(int companyId, int advanceId, AdjustAdvanceRequest req, int userId) =>
            _dealsRepo.AdjustAdvanceAgainstInvoiceAsync(companyId, advanceId, req, userId);

        public Task<(bool Ok, string Error)> ReverseOrRefundPaymentAsync(int companyId, int dealId, int paymentId, ReversePaymentRequest req, int userId) =>
            _dealsRepo.ReverseOrRefundPaymentAsync(companyId, dealId, paymentId, req, userId);
    }
}
