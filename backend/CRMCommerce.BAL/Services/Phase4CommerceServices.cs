#nullable disable

using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase4CommerceServices : IPhase4CommerceServices
    {
        private readonly IPhase4CommerceRepositories _repo;

        public Phase4CommerceServices(IPhase4CommerceRepositories repo)
        {
            _repo = repo;
        }

        // ── CUSTOMERS ────────────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, SaveCustomerDto dto, int userId)
        {
            return await _repo.SaveCustomerAsync(companyId, id, dto, userId);
        }

        public async Task<(CustomerDto Customer, IEnumerable<CustomerAddressDto> Addresses)> GetCustomerByIdAsync(int companyId, int id)
        {
            return await _repo.GetCustomerByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, string status, int page, int pageSize)
        {
            return await _repo.GetAllCustomersAsync(companyId, search, status, page, pageSize);
        }

        public async Task<string> UpdateCustomerStatusAsync(int companyId, int id, string status, int userId)
        {
            return await _repo.UpdateCustomerStatusAsync(companyId, id, status, userId);
        }

        public async Task<string> DeleteCustomerAsync(int companyId, int id, int userId)
        {
            return await _repo.DeleteCustomerAsync(companyId, id, userId);
        }

        // ── CUSTOMER ADDRESSES ───────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveCustomerAddressAsync(int companyId, int id, SaveCustomerAddressDto dto, int userId)
        {
            return await _repo.SaveCustomerAddressAsync(companyId, id, dto, userId);
        }

        public async Task<string> DeleteCustomerAddressAsync(int companyId, int customerId, int id, int userId)
        {
            return await _repo.DeleteCustomerAddressAsync(companyId, customerId, id, userId);
        }

        public async Task<CustomerAddressDto> GetCustomerAddressByIdAsync(int companyId, int customerId, int addressId)
        {
            return await _repo.GetCustomerAddressByIdAsync(companyId, customerId, addressId);
        }

        public async Task<IEnumerable<CustomerAddressDto>> GetCustomerAddressesAsync(int companyId, int customerId)
        {
            return await _repo.GetCustomerAddressesAsync(companyId, customerId);
        }

        public async Task<string> SetCustomerAddressDefaultBillingAsync(int companyId, int customerId, int addressId, int userId)
        {
            return await _repo.SetCustomerAddressDefaultBillingAsync(companyId, customerId, addressId, userId);
        }

        public async Task<string> SetCustomerAddressDefaultShippingAsync(int companyId, int customerId, int addressId, int userId)
        {
            return await _repo.SetCustomerAddressDefaultShippingAsync(companyId, customerId, addressId, userId);
        }

        // ── DEALERS ──────────────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveDealerAsync(int companyId, int id, SaveDealerDto dto, int userId)
        {
            return await _repo.SaveDealerAsync(companyId, id, dto, userId);
        }

        public async Task<(DealerDto Dealer, IEnumerable<DealerAddressDto> Addresses, DealerCreditDto Credit)> GetDealerByIdAsync(int companyId, int id)
        {
            return await _repo.GetDealerByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<DealerDto> Items, int TotalCount)> GetAllDealersAsync(int companyId, string search, string status, int page, int pageSize)
        {
            return await _repo.GetAllDealersAsync(companyId, search, status, page, pageSize);
        }

        public async Task<string> UpdateDealerStatusAsync(int companyId, int id, string status, int userId)
        {
            return await _repo.UpdateDealerStatusAsync(companyId, id, status, userId);
        }

        public async Task<string> DeleteDealerAsync(int companyId, int id, int userId)
        {
            return await _repo.DeleteDealerAsync(companyId, id, userId);
        }

        // ── DEALER ADDRESSES ─────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveDealerAddressAsync(int companyId, int id, SaveDealerAddressDto dto, int userId)
        {
            return await _repo.SaveDealerAddressAsync(companyId, id, dto, userId);
        }

        public async Task<string> DeleteDealerAddressAsync(int companyId, int dealerId, int id, int userId)
        {
            return await _repo.DeleteDealerAddressAsync(companyId, dealerId, id, userId);
        }

        public async Task<DealerAddressDto> GetDealerAddressByIdAsync(int companyId, int dealerId, int addressId)
        {
            return await _repo.GetDealerAddressByIdAsync(companyId, dealerId, addressId);
        }

        public async Task<IEnumerable<DealerAddressDto>> GetDealerAddressesAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerAddressesAsync(companyId, dealerId);
        }

        public async Task<string> SetDealerAddressDefaultBillingAsync(int companyId, int dealerId, int addressId, int userId)
        {
            return await _repo.SetDealerAddressDefaultBillingAsync(companyId, dealerId, addressId, userId);
        }

        public async Task<string> SetDealerAddressDefaultShippingAsync(int companyId, int dealerId, int addressId, int userId)
        {
            return await _repo.SetDealerAddressDefaultShippingAsync(companyId, dealerId, addressId, userId);
        }

        // ── DEALER PRICING ───────────────────────────────────────────────────

        public async Task<IEnumerable<DealerPricingDto>> GetDealerPricingAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerPricingAsync(companyId, dealerId);
        }

        public async Task<string> SaveDealerPricingAsync(int companyId, SaveDealerPricingDto dto, int userId)
        {
            return await _repo.SaveDealerPricingAsync(companyId, dto, userId);
        }

        public async Task<IEnumerable<DealerPricingHistoryDto>> GetDealerPricingHistoryAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerPricingHistoryAsync(companyId, dealerId);
        }

        // ── DEALER CREDIT & LEDGER ───────────────────────────────────────────

        public async Task<DealerCreditDto> GetDealerCreditSummaryAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerCreditSummaryAsync(companyId, dealerId);
        }

        public async Task<string> UpdateDealerCreditAsync(int companyId, int dealerId, decimal creditLimit, int userId)
        {
            return await _repo.UpdateDealerCreditAsync(companyId, dealerId, creditLimit, userId);
        }

        public async Task<IEnumerable<DealerCreditHistoryDto>> GetDealerCreditHistoryAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerCreditHistoryAsync(companyId, dealerId);
        }

        public async Task<string> AddDealerLedgerEntryAsync(int companyId, AddDealerLedgerDto dto, int userId)
        {
            return await _repo.AddDealerLedgerEntryAsync(companyId, dto, userId);
        }

        public async Task<IEnumerable<DealerLedgerDto>> GetDealerLedgerAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerLedgerAsync(companyId, dealerId);
        }

        public async Task<DealerLedgerSummaryDto> GetDealerLedgerSummaryAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerLedgerSummaryAsync(companyId, dealerId);
        }

        // ── OUTSTANDING TRACKING ─────────────────────────────────────────────

        public async Task<IEnumerable<OutstandingReportDto>> GetOutstandingReportAsync(int companyId)
        {
            return await _repo.GetOutstandingReportAsync(companyId);
        }

        public async Task<OutstandingReportDto> GetDealerOutstandingDetailAsync(int companyId, int dealerId)
        {
            return await _repo.GetDealerOutstandingDetailAsync(companyId, dealerId);
        }

        // ── DASHBOARDS & REPORTS ─────────────────────────────────────────────

        public async Task<CommerceDashboardMetricsDto> GetDashboardMetricsAsync(int companyId)
        {
            return await _repo.GetDashboardMetricsAsync(companyId);
        }

        public async Task<IEnumerable<DashboardChartDto>> GetCustomerGrowthChartAsync(int companyId)
        {
            return await _repo.GetCustomerGrowthChartAsync(companyId);
        }

        public async Task<IEnumerable<DashboardChartDto>> GetDealerGrowthChartAsync(int companyId)
        {
            return await _repo.GetDealerGrowthChartAsync(companyId);
        }

        public async Task<IEnumerable<DashboardChartDto>> GetOutstandingTrendChartAsync(int companyId)
        {
            return await _repo.GetOutstandingTrendChartAsync(companyId);
        }

        public async Task<IEnumerable<CommerceRankingDto>> GetTopDealersAsync(int companyId)
        {
            return await _repo.GetTopDealersAsync(companyId);
        }

        public async Task<IEnumerable<CommerceRankingDto>> GetTopCustomersAsync(int companyId)
        {
            return await _repo.GetTopCustomersAsync(companyId);
        }

        public async Task<IEnumerable<CustomerDto>> GetCustomerReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            return await _repo.GetCustomerReportAsync(companyId, filter);
        }

        public async Task<IEnumerable<DealerDto>> GetDealerReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            return await _repo.GetDealerReportAsync(companyId, filter);
        }

        public async Task<IEnumerable<OutstandingReportDto>> GetOutstandingReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            return await _repo.GetOutstandingReportAsync(companyId, filter);
        }

        public async Task<IEnumerable<DealerPricingDto>> GetDealerPricingReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            return await _repo.GetDealerPricingReportAsync(companyId, filter);
        }
    }
}
