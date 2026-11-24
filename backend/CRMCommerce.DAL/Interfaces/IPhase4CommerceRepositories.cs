#nullable disable

using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IPhase4CommerceRepositories
    {
        // ── CUSTOMERS ────────────────────────────────────────────────────────

        Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, SaveCustomerDto dto, int userId);
        Task<(CustomerDto Customer, IEnumerable<CustomerAddressDto> Addresses)> GetCustomerByIdAsync(int companyId, int id);
        Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, string status, int page, int pageSize);
        Task<string> UpdateCustomerStatusAsync(int companyId, int id, string status, int userId);
        Task<string> DeleteCustomerAsync(int companyId, int id, int userId);

        Task<(int Id, string Error)> SaveCustomerAddressAsync(int companyId, int id, SaveCustomerAddressDto dto, int userId);
        Task<string> DeleteCustomerAddressAsync(int companyId, int customerId, int id, int userId);
        Task<CustomerAddressDto> GetCustomerAddressByIdAsync(int companyId, int customerId, int addressId);
        Task<IEnumerable<CustomerAddressDto>> GetCustomerAddressesAsync(int companyId, int customerId);
        Task<string> SetCustomerAddressDefaultBillingAsync(int companyId, int customerId, int addressId, int userId);
        Task<string> SetCustomerAddressDefaultShippingAsync(int companyId, int customerId, int addressId, int userId);

        // ── DEALERS ──────────────────────────────────────────────────────────

        Task<(int Id, string Error)> SaveDealerAsync(int companyId, int id, SaveDealerDto dto, int userId);
        Task<(DealerDto Dealer, IEnumerable<DealerAddressDto> Addresses, DealerCreditDto Credit)> GetDealerByIdAsync(int companyId, int id);
        Task<(IEnumerable<DealerDto> Items, int TotalCount)> GetAllDealersAsync(int companyId, string search, string status, int page, int pageSize);
        Task<string> UpdateDealerStatusAsync(int companyId, int id, string status, int userId);
        Task<string> DeleteDealerAsync(int companyId, int id, int userId);

        Task<(int Id, string Error)> SaveDealerAddressAsync(int companyId, int id, SaveDealerAddressDto dto, int userId);
        Task<string> DeleteDealerAddressAsync(int companyId, int dealerId, int id, int userId);
        Task<DealerAddressDto> GetDealerAddressByIdAsync(int companyId, int dealerId, int addressId);
        Task<IEnumerable<DealerAddressDto>> GetDealerAddressesAsync(int companyId, int dealerId);
        Task<string> SetDealerAddressDefaultBillingAsync(int companyId, int dealerId, int addressId, int userId);
        Task<string> SetDealerAddressDefaultShippingAsync(int companyId, int dealerId, int addressId, int userId);
        
        // Dealer Pricing
        Task<IEnumerable<DealerPricingDto>> GetDealerPricingAsync(int companyId, int dealerId);
        Task<string> SaveDealerPricingAsync(int companyId, SaveDealerPricingDto dto, int userId);
        Task<IEnumerable<DealerPricingHistoryDto>> GetDealerPricingHistoryAsync(int companyId, int dealerId);

        // Dealer Credit & Ledger
        Task<DealerCreditDto> GetDealerCreditSummaryAsync(int companyId, int dealerId);
        Task<string> UpdateDealerCreditAsync(int companyId, int dealerId, decimal creditLimit, int userId);
        Task<IEnumerable<DealerCreditHistoryDto>> GetDealerCreditHistoryAsync(int companyId, int dealerId);
        Task<string> AddDealerLedgerEntryAsync(int companyId, AddDealerLedgerDto dto, int userId);
        Task<IEnumerable<DealerLedgerDto>> GetDealerLedgerAsync(int companyId, int dealerId);
        Task<DealerLedgerSummaryDto> GetDealerLedgerSummaryAsync(int companyId, int dealerId);

        // Outstanding Tracking
        Task<IEnumerable<OutstandingReportDto>> GetOutstandingReportAsync(int companyId);
        Task<OutstandingReportDto> GetDealerOutstandingDetailAsync(int companyId, int dealerId);

        // Dashboards & Reports
        Task<CommerceDashboardMetricsDto> GetDashboardMetricsAsync(int companyId);
        Task<IEnumerable<DashboardChartDto>> GetCustomerGrowthChartAsync(int companyId);
        Task<IEnumerable<DashboardChartDto>> GetDealerGrowthChartAsync(int companyId);
        Task<IEnumerable<DashboardChartDto>> GetOutstandingTrendChartAsync(int companyId);
        Task<IEnumerable<CommerceRankingDto>> GetTopDealersAsync(int companyId);
        Task<IEnumerable<CommerceRankingDto>> GetTopCustomersAsync(int companyId);
        Task<IEnumerable<CustomerDto>> GetCustomerReportAsync(int companyId, CommerceReportFilterDto filter);
        Task<IEnumerable<DealerDto>> GetDealerReportAsync(int companyId, CommerceReportFilterDto filter);
        Task<IEnumerable<OutstandingReportDto>> GetOutstandingReportAsync(int companyId, CommerceReportFilterDto filter);
        Task<IEnumerable<DealerPricingDto>> GetDealerPricingReportAsync(int companyId, CommerceReportFilterDto filter);
    }
}
