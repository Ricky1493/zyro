using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using System.IO;
using ExcelDataReader;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase2CrmServices : IPhase2CrmServices
    {
        private readonly IPhase2CrmRepositories _crmRepositories;

        public Phase2CrmServices(IPhase2CrmRepositories crmRepositories)
        {
            _crmRepositories = crmRepositories;
        }

        public async Task<(int Id, string Error)> SaveLeadAsync(CrmLeadDto dto, int userId)
        {
            if (string.IsNullOrWhiteSpace(dto.LeadCode))
                dto.LeadCode = "LD" + DateTime.Now.ToString("yyyyMMddHHmmssfff");
                
            return await _crmRepositories.SaveLeadAsync(dto, userId);
        }

        public async Task<CrmLeadDetailsDto> GetLeadByIdAsync(int companyId, int leadId)
        {
            return await _crmRepositories.GetLeadByIdAsync(companyId, leadId);
        }

        public async Task<(IEnumerable<CrmLeadDto> Items, int TotalCount)> GetAllLeadsAsync(int companyId, string search, string status, int assignedEmployeeId, int page, int pageSize, string source = "", DateTime? fromDate = null, DateTime? toDate = null)
        {
            return await _crmRepositories.GetAllLeadsAsync(companyId, search, status, assignedEmployeeId, page, pageSize, source, fromDate, toDate);
        }

        public async Task<string> UpdateLeadStatusAsync(int companyId, int leadId, string status, int userId)
        {
            return await _crmRepositories.UpdateLeadStatusAsync(companyId, leadId, status, userId);
        }

        public async Task<string> AssignLeadAsync(int companyId, int leadId, int employeeId, int userId)
        {
            return await _crmRepositories.AssignLeadAsync(companyId, leadId, employeeId, userId);
        }

        public async Task<string> BulkAssignLeadsAsync(int companyId, List<int> leadIds, int employeeId, int userId)
        {
            int successCount = 0;
            foreach (var id in leadIds)
            {
                var err = await _crmRepositories.AssignLeadAsync(companyId, id, employeeId, userId);
                if (string.IsNullOrEmpty(err)) successCount++;
            }
            return $"Successfully assigned {successCount} leads.";
        }

        public async Task<string> SaveFollowUpAsync(CrmLeadFollowUpDto dto, int userId)
        {
            return await _crmRepositories.SaveFollowUpAsync(dto, userId);
        }

        public async Task<CrmDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, int employeeId)
        {
            return await _crmRepositories.GetDashboardMetricsAsync(companyId, employeeId);
        }

        public async Task<string> ImportLeadsAsync(int companyId, Stream excelStream, int userId)
        {
            try
            {
                System.Text.Encoding.RegisterProvider(System.Text.CodePagesEncodingProvider.Instance);
                using var reader = ExcelReaderFactory.CreateReader(excelStream);
                var result = reader.AsDataSet(new ExcelDataSetConfiguration()
                {
                    ConfigureDataTable = (_) => new ExcelDataTableConfiguration()
                    {
                        UseHeaderRow = true
                    }
                });

                if (result.Tables.Count == 0) return "No data found in Excel file.";
                
                var table = result.Tables[0];
                int imported = 0;
                int failed = 0;

                // Pre-load states and cities to support master
                var statesList = (await _crmRepositories.GetAllStatesAsync(companyId)).ToList();
                var citiesList = (await _crmRepositories.GetAllCitiesAsync(companyId)).ToList();
                
                var stateDict = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                foreach (var s in statesList) { stateDict[s.StateName] = s.Id; }

                var cityDict = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
                foreach (var c in citiesList) { cityDict[$"{c.StateId}_{c.CityName}"] = c.Id; }

                foreach (System.Data.DataRow row in table.Rows)
                {
                    try
                    {
                        var stateName = row.Table.Columns.Contains("State") ? row["State"]?.ToString()?.Trim() : null;
                        var cityName = row.Table.Columns.Contains("City") ? row["City"]?.ToString()?.Trim() : null;
                        int currentStateId = 0;

                        if (!string.IsNullOrWhiteSpace(stateName))
                        {
                            if (!stateDict.TryGetValue(stateName, out currentStateId))
                            {
                                var (newId, err) = await _crmRepositories.SaveStateAsync(new CRMCommerce.MODEL.DTOs.CompanyStateDto { CompanyId = companyId, StateName = stateName, IsActive = true });
                                if (string.IsNullOrEmpty(err) && newId > 0)
                                {
                                    currentStateId = newId;
                                    stateDict[stateName] = newId;
                                }
                            }

                            if (currentStateId > 0 && !string.IsNullOrWhiteSpace(cityName))
                            {
                                string cityKey = $"{currentStateId}_{cityName}";
                                if (!cityDict.ContainsKey(cityKey))
                                {
                                    var (newId, err) = await _crmRepositories.SaveCityAsync(new CRMCommerce.MODEL.DTOs.CompanyCityDto { CompanyId = companyId, StateId = currentStateId, CityName = cityName, IsActive = true });
                                    if (string.IsNullOrEmpty(err) && newId > 0)
                                    {
                                        cityDict[cityKey] = newId;
                                    }
                                }
                            }
                        }

                        // Map columns using standard names or indices if headers are unpredictable
                        // Let's assume standard headers exactly as requested
                        var dto = new CrmLeadDto
                        {
                            CompanyId = companyId,
                            LeadName = row.Table.Columns.Contains("Lead Name") ? row["Lead Name"]?.ToString() : null,
                            Designation = row.Table.Columns.Contains("Designation") ? row["Designation"]?.ToString() : null,
                            CompanyName = row.Table.Columns.Contains("Company Name") ? row["Company Name"]?.ToString() : null,
                            ContactPerson = row.Table.Columns.Contains("Contact Person") ? row["Contact Person"]?.ToString() : null,
                            Mobile = row.Table.Columns.Contains("Mobile") ? row["Mobile"]?.ToString() : null,
                            AlternateMobile = row.Table.Columns.Contains("Alternate Mobile") ? row["Alternate Mobile"]?.ToString() : null,
                            Email = row.Table.Columns.Contains("Email") ? row["Email"]?.ToString() : null,
                            Industry = row.Table.Columns.Contains("Industry") ? row["Industry"]?.ToString() : null,
                            Website = row.Table.Columns.Contains("Website") ? row["Website"]?.ToString() : null,
                            Address = row.Table.Columns.Contains("Address") ? row["Address"]?.ToString() : null,
                            City = cityName,
                            State = stateName,
                            Requirement = row.Table.Columns.Contains("Requirement") ? row["Requirement"]?.ToString() : null,
                            Source = row.Table.Columns.Contains("Source") ? row["Source"]?.ToString() : "Excel Import",
                            Status = "New",
                            Remarks = row.Table.Columns.Contains("Remarks") ? row["Remarks"]?.ToString() : null,
                            LeadCode = "LD" + DateTime.Now.ToString("yyyyMMddHHmmssfff") + new Random().Next(100, 999).ToString()
                        };

                        var leadDateStr = row.Table.Columns.Contains("Lead Date") ? row["Lead Date"]?.ToString() : (row.Table.Columns.Contains("Creation Date") ? row["Creation Date"]?.ToString() : null);
                        if (!string.IsNullOrWhiteSpace(leadDateStr) && DateTime.TryParse(leadDateStr, out var parsedDate))
                        {
                            dto.CreatedAt = parsedDate;
                        }

                        if (string.IsNullOrWhiteSpace(dto.LeadName) || string.IsNullOrWhiteSpace(dto.Mobile))
                        {
                            failed++;
                            continue;
                        }

                        var (id, error) = await _crmRepositories.SaveLeadAsync(dto, userId);
                        if (string.IsNullOrEmpty(error))
                            imported++;
                        else
                            failed++;
                    }
                    catch
                    {
                        failed++;
                    }
                }

                return $"Import complete: {imported} imported, {failed} failed.";
            }
            catch (Exception ex)
            {
                return $"Failed to parse Excel: {ex.Message}";
            }
        }

        public async Task<string> ImportLeadsJsonAsync(int companyId, List<ImportLeadRowDto> rows, int userId)
        {
            int imported = 0, failed = 0;
            var statesList = (await _crmRepositories.GetAllStatesAsync(companyId)).ToList();
            var citiesList = (await _crmRepositories.GetAllCitiesAsync(companyId)).ToList();
            var stateDict = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            foreach (var s in statesList) stateDict[s.StateName] = s.Id;
            var cityDict = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            foreach (var c in citiesList) cityDict[$"{c.StateId}_{c.CityName}"] = c.Id;

            foreach (var row in rows)
            {
                try
                {
                    int currentStateId = 0;
                    if (!string.IsNullOrWhiteSpace(row.State))
                    {
                        if (!stateDict.TryGetValue(row.State, out currentStateId))
                        {
                            var (newId, err) = await _crmRepositories.SaveStateAsync(new CRMCommerce.MODEL.DTOs.CompanyStateDto { CompanyId = companyId, StateName = row.State, IsActive = true });
                            if (string.IsNullOrEmpty(err) && newId > 0) { currentStateId = newId; stateDict[row.State] = newId; }
                        }
                        if (currentStateId > 0 && !string.IsNullOrWhiteSpace(row.City))
                        {
                            string cityKey = $"{currentStateId}_{row.City}";
                            if (!cityDict.ContainsKey(cityKey))
                            {
                                var (newId, err) = await _crmRepositories.SaveCityAsync(new CRMCommerce.MODEL.DTOs.CompanyCityDto { CompanyId = companyId, StateId = currentStateId, CityName = row.City, IsActive = true });
                                if (string.IsNullOrEmpty(err) && newId > 0) cityDict[cityKey] = newId;
                            }
                        }
                    }

                    var dto = new CrmLeadDto
                    {
                        CompanyId = companyId,
                        LeadName = row.LeadName,
                        Designation = row.Designation,
                        CompanyName = row.CompanyName,
                        ContactPerson = row.ContactPerson,
                        Mobile = row.Mobile,
                        AlternateMobile = row.AlternateMobile,
                        Email = row.Email,
                        Industry = row.Industry,
                        Website = row.Website,
                        Address = row.Address,
                        City = row.City,
                        State = row.State,
                        Requirement = row.Requirement,
                        Source = string.IsNullOrWhiteSpace(row.Source) ? "Excel Import" : row.Source,
                        Status = string.IsNullOrWhiteSpace(row.Status) ? "New" : row.Status,
                        Remarks = row.Remarks,
                        LeadCode = "LD" + DateTime.Now.ToString("yyyyMMddHHmmssfff") + new Random().Next(100, 999).ToString()
                    };
                    
                    if (!string.IsNullOrWhiteSpace(row.LeadDate) && DateTime.TryParse(row.LeadDate, out var parsedLeadDate))
                    {
                        dto.CreatedAt = parsedLeadDate;
                    }
                    var (id, error) = await _crmRepositories.SaveLeadAsync(dto, userId);
                    if (string.IsNullOrEmpty(error)) imported++; else failed++;
                }
                catch { failed++; }
            }
            return $"Import complete: {imported} imported, {failed} failed.";
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadReportDto>> GetLeadReportAsync(int companyId)
        {
            return await _crmRepositories.GetLeadReportAsync(companyId);
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmEmployeeReportDto>> GetEmployeeReportAsync(int companyId)
        {
            return await _crmRepositories.GetEmployeeReportAsync(companyId);
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadSourceReportDto>> GetLeadSourceReportAsync(int companyId)
        {
            return await _crmRepositories.GetLeadSourceReportAsync(companyId);
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmConversionReportDto>> GetConversionReportAsync(int companyId)
        {
            return await _crmRepositories.GetConversionReportAsync(companyId);
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmTopProductReportDto>> GetTopProductsReportAsync(int companyId)
        {
            return await _crmRepositories.GetTopProductsReportAsync(companyId);
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto>> GetLeadProductsAsync(int companyId, int leadId)
            => await _crmRepositories.GetLeadProductsAsync(companyId, leadId);

        public async Task<int> SaveLeadProductAsync(int companyId, int leadId, CRMCommerce.MODEL.DTOs.Deals.LeadProductDto req)
            => await _crmRepositories.SaveLeadProductAsync(companyId, leadId, req);

        public async Task SyncLeadProductsAsync(int companyId, int leadId, List<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto> items)
            => await _crmRepositories.SyncLeadProductsAsync(companyId, leadId, items);

        public async Task<bool> DeleteLeadProductAsync(int companyId, int leadId, int rowId)
            => await _crmRepositories.DeleteLeadProductAsync(companyId, leadId, rowId);

        public async Task<string> DeleteLeadAsync(int companyId, int leadId)
        {
            return await _crmRepositories.DeleteLeadAsync(companyId, leadId);
        }

        public async Task<(int Id, string Error)> SaveLeadNoteAsync(SaveCrmLeadNoteDto dto, int userId)
        {
            return await _crmRepositories.SaveLeadNoteAsync(dto, userId);
        }

        public async Task<string> DeleteLeadNoteAsync(int companyId, int noteId)
        {
            return await _crmRepositories.DeleteLeadNoteAsync(companyId, noteId);
        }

        public async Task<(int Id, string Error)> UploadLeadDocumentAsync(int companyId, int leadId, string fileName, string fileUrl, string fileType, int fileSize, int userId)
        {
            return await _crmRepositories.UploadLeadDocumentAsync(companyId, leadId, fileName, fileUrl, fileType, fileSize, userId);
        }

        public async Task<string> DeleteLeadDocumentAsync(int companyId, int docId)
        {
            return await _crmRepositories.DeleteLeadDocumentAsync(companyId, docId);
        }

        public async Task<(int Id, string Error)> SaveStateAsync(CompanyStateDto dto)
        {
            return await _crmRepositories.SaveStateAsync(dto);
        }

        public async Task<IEnumerable<CompanyStateDto>> GetAllStatesAsync(int companyId)
        {
            return await _crmRepositories.GetAllStatesAsync(companyId);
        }

        public async Task<string> DeleteStateAsync(int companyId, int id)
        {
            return await _crmRepositories.DeleteStateAsync(companyId, id);
        }

        public async Task<(int Id, string Error)> SaveCityAsync(CompanyCityDto dto)
        {
            return await _crmRepositories.SaveCityAsync(dto);
        }

        public async Task<IEnumerable<CompanyCityDto>> GetAllCitiesAsync(int companyId, int? stateId = null)
        {
            return await _crmRepositories.GetAllCitiesAsync(companyId, stateId);
        }

        public async Task<string> DeleteCityAsync(int companyId, int id)
        {
            return await _crmRepositories.DeleteCityAsync(companyId, id);
        }

        public async Task<CRMCommerce.MODEL.DTOs.Reports.EmployeePerformanceDto> GetEmployeePerformanceAsync(int companyId, int employeeId)
        {
            return await _crmRepositories.GetEmployeePerformanceAsync(companyId, employeeId);
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.EmployeeFollowupActivityDto>> GetEmployeeFollowupsAsync(int companyId, int employeeId, int page, int pageSize)
        {
            return await _crmRepositories.GetEmployeeFollowupsAsync(companyId, employeeId, page, pageSize);
        }

        public async Task<FollowUpWorkspaceResponseDto> GetFollowUpWorkspaceAsync(int companyId, int assignedEmployeeId, string scope, string followupType, string search, int page, int pageSize)
        {
            return await _crmRepositories.GetFollowUpWorkspaceAsync(companyId, assignedEmployeeId, scope, followupType, search, page, pageSize);
        }

        public async Task<string> UpdateFollowUpOutcomeAsync(int companyId, int followUpId, UpdateFollowUpOutcomeDto dto, int userId)
        {
            return await _crmRepositories.UpdateFollowUpOutcomeAsync(companyId, followUpId, dto, userId);
        }

        public async Task<LeadAgingSummaryDto> GetLeadAgingSummaryAsync(int companyId)
        {
            return await _crmRepositories.GetLeadAgingSummaryAsync(companyId);
        }

        public async Task<IEnumerable<CrmSalesTargetDto>> GetSalesTargetsAsync(int companyId, string periodKey)
        {
            return await _crmRepositories.GetSalesTargetsAsync(companyId, periodKey);
        }

        public async Task<(int Id, string Error)> SaveSalesTargetAsync(int companyId, SaveSalesTargetDto dto, int userId)
        {
            return await _crmRepositories.SaveSalesTargetAsync(companyId, dto, userId);
        }

        public async Task<PerformanceTrackingSummaryDto> GetPerformanceTrackingSummaryAsync(int companyId, string periodKey)
        {
            return await _crmRepositories.GetPerformanceTrackingSummaryAsync(companyId, periodKey);
        }

        public async Task<(int Id, string InvoiceNo, string Error)> ConvertProformaToTaxInvoiceAsync(int companyId, int proformaId, int userId)
        {
            return await _crmRepositories.ConvertProformaToTaxInvoiceAsync(companyId, proformaId, userId);
        }

        public async Task<CustomerCrmHistoryDto> GetCustomerCrmHistoryAsync(int companyId, int customerId)
        {
            return await _crmRepositories.GetCustomerCrmHistoryAsync(companyId, customerId);
        }

        public Task<IEnumerable<CrmLeadFollowUpDto>> GetEntityFollowUpsAsync(int companyId, string entityType, int entityId) =>
            _crmRepositories.GetEntityFollowUpsAsync(companyId, entityType, entityId);

        public Task<string> SaveEntityFollowUpAsync(CrmLeadFollowUpDto dto, int userId) =>
            _crmRepositories.SaveEntityFollowUpAsync(dto, userId);

        public Task<IEnumerable<CrmCentralDocumentDto>> GetCentralDocumentsAsync(int companyId, string entityType, int entityId) =>
            _crmRepositories.GetCentralDocumentsAsync(companyId, entityType, entityId);

        public Task<(int Id, string Error)> SaveCentralDocumentAsync(int companyId, SaveCrmCentralDocumentRequest req, int userId, int? parentDocumentId = null) =>
            _crmRepositories.SaveCentralDocumentAsync(companyId, req, userId, parentDocumentId);

        public Task<string> ReviewCentralDocumentAsync(int companyId, int docId, ReviewCrmDocumentRequest req, int userId) =>
            _crmRepositories.ReviewCentralDocumentAsync(companyId, docId, req, userId);

        public Task<IEnumerable<CrmDocumentReviewDto>> GetDocumentReviewsAsync(int companyId, int docId) =>
            _crmRepositories.GetDocumentReviewsAsync(companyId, docId);

        public Task<string> DeleteCentralDocumentAsync(int companyId, int docId, int userId) =>
            _crmRepositories.DeleteCentralDocumentAsync(companyId, docId, userId);
    }
}
