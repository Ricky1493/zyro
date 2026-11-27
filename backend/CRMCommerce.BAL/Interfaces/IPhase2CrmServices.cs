using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IPhase2CrmServices
    {
        Task<(int Id, string Error)> SaveLeadAsync(CrmLeadDto dto, int userId);
        Task<CrmLeadDetailsDto> GetLeadByIdAsync(int companyId, int leadId);
        Task<(IEnumerable<CrmLeadDto> Items, int TotalCount)> GetAllLeadsAsync(int companyId, string search, string status, int assignedEmployeeId, int page, int pageSize, string source = "", DateTime? fromDate = null, DateTime? toDate = null);
        Task<string> UpdateLeadStatusAsync(int companyId, int leadId, string status, int userId);
        Task<string> AssignLeadAsync(int companyId, int leadId, int employeeId, int userId);
        Task<string> BulkAssignLeadsAsync(int companyId, List<int> leadIds, int employeeId, int userId);
        Task<string> SaveFollowUpAsync(CrmLeadFollowUpDto dto, int userId);
        Task<CrmDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, int employeeId);
        Task<string> ImportLeadsAsync(int companyId, System.IO.Stream excelStream, int userId);
        Task<string> ImportLeadsJsonAsync(int companyId, List<ImportLeadRowDto> rows, int userId);
        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadReportDto>> GetLeadReportAsync(int companyId);
        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmEmployeeReportDto>> GetEmployeeReportAsync(int companyId);
        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadSourceReportDto>> GetLeadSourceReportAsync(int companyId);
        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmConversionReportDto>> GetConversionReportAsync(int companyId);
        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmTopProductReportDto>> GetTopProductsReportAsync(int companyId);

        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto>> GetLeadProductsAsync(int companyId, int leadId);
        Task<int> SaveLeadProductAsync(int companyId, int leadId, CRMCommerce.MODEL.DTOs.Deals.LeadProductDto req);
        Task SyncLeadProductsAsync(int companyId, int leadId, List<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto> items);
        Task<bool> DeleteLeadProductAsync(int companyId, int leadId, int rowId);
        Task<string> DeleteLeadAsync(int companyId, int leadId);
        Task<(int Id, string Error)> SaveLeadNoteAsync(SaveCrmLeadNoteDto dto, int userId);
        Task<string> DeleteLeadNoteAsync(int companyId, int noteId);
        Task<(int Id, string Error)> UploadLeadDocumentAsync(int companyId, int leadId, string fileName, string fileUrl, string fileType, int fileSize, int userId);
        Task<string> DeleteLeadDocumentAsync(int companyId, int docId);

        Task<(int Id, string Error)> SaveStateAsync(CompanyStateDto dto);
        Task<IEnumerable<CompanyStateDto>> GetAllStatesAsync(int companyId);
        Task<string> DeleteStateAsync(int companyId, int id);
        
        Task<(int Id, string Error)> SaveCityAsync(CompanyCityDto dto);
        Task<IEnumerable<CompanyCityDto>> GetAllCitiesAsync(int companyId, int? stateId = null);
        Task<string> DeleteCityAsync(int companyId, int id);

        Task<CRMCommerce.MODEL.DTOs.Reports.EmployeePerformanceDto> GetEmployeePerformanceAsync(int companyId, int employeeId);
        Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.EmployeeFollowupActivityDto>> GetEmployeeFollowupsAsync(int companyId, int employeeId, int page, int pageSize);

        // Borg Sales CRM 7 Modules
        Task<FollowUpWorkspaceResponseDto> GetFollowUpWorkspaceAsync(int companyId, int assignedEmployeeId, string scope, string followupType, string search, int page, int pageSize);
        Task<string> UpdateFollowUpOutcomeAsync(int companyId, int followUpId, UpdateFollowUpOutcomeDto dto, int userId);
        Task<LeadAgingSummaryDto> GetLeadAgingSummaryAsync(int companyId);
        Task<IEnumerable<CrmSalesTargetDto>> GetSalesTargetsAsync(int companyId, string periodKey);
        Task<(int Id, string Error)> SaveSalesTargetAsync(int companyId, SaveSalesTargetDto dto, int userId);
        Task<PerformanceTrackingSummaryDto> GetPerformanceTrackingSummaryAsync(int companyId, string periodKey);
        Task<(int Id, string InvoiceNo, string Error)> ConvertProformaToTaxInvoiceAsync(int companyId, int proformaId, int userId);
        Task<CustomerCrmHistoryDto> GetCustomerCrmHistoryAsync(int companyId, int customerId);

        // Centralized Multi-Entity Follow-ups & Documents
        Task<IEnumerable<CrmLeadFollowUpDto>> GetEntityFollowUpsAsync(int companyId, string entityType, int entityId);
        Task<string> SaveEntityFollowUpAsync(CrmLeadFollowUpDto dto, int userId);
        Task<IEnumerable<CrmCentralDocumentDto>> GetCentralDocumentsAsync(int companyId, string entityType, int entityId);
        Task<(int Id, string Error)> SaveCentralDocumentAsync(int companyId, SaveCrmCentralDocumentRequest req, int userId, int? parentDocumentId = null);
        Task<string> ReviewCentralDocumentAsync(int companyId, int docId, ReviewCrmDocumentRequest req, int userId);
        Task<IEnumerable<CrmDocumentReviewDto>> GetDocumentReviewsAsync(int companyId, int docId);
        Task<string> DeleteCentralDocumentAsync(int companyId, int docId, int userId);
    }
}
