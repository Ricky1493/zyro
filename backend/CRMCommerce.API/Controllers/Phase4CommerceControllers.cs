#nullable disable

using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.MODEL.DTOs;
using CRMCommerce.COMMON.Models;

namespace CRMCommerce.API.Controllers
{
    [Authorize(Roles = AppConstants.AllCompanyRoles)]
    [ApiController]
    [Route("api/companies/{companyId:int}")]
    public class Phase4CommerceControllers : ControllerBase
    {
        private readonly IPhase4CommerceServices _svc;

        public Phase4CommerceControllers(IPhase4CommerceServices svc)
        {
            _svc = svc;
        }

        private int GetUserId()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idStr, out var id) ? id : 0;
        }

        // ====================================================================
        // CUSTOMERS
        // ====================================================================

        [HttpGet("customers")]
        public async Task<IActionResult> GetAllCustomers(int companyId, [FromQuery] string search, [FromQuery] string status, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllCustomersAsync(companyId, search, status, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items, totalCount }));
        }

        [HttpGet("customers/{id}")]
        public async Task<IActionResult> GetCustomerById(int companyId, int id)
        {
            var (customer, addresses) = await _svc.GetCustomerByIdAsync(companyId, id);
            if (customer == null) return NotFound(ApiResponse<string>.Fail("Customer not found."));
            return Ok(ApiResponse<object>.Ok(new { customer, addresses }));
        }

        [HttpPost("customers")]
        public async Task<IActionResult> CreateCustomer(int companyId, [FromBody] SaveCustomerDto dto)
        {
            var (newId, err) = await _svc.SaveCustomerAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "Customer created successfully."));
        }

        [HttpPut("customers/{id}")]
        public async Task<IActionResult> UpdateCustomer(int companyId, int id, [FromBody] SaveCustomerDto dto)
        {
            var (_, err) = await _svc.SaveCustomerAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(id, "Customer updated successfully."));
        }

        [HttpPut("customers/{id}/status")]
        public async Task<IActionResult> UpdateCustomerStatus(int companyId, int id, [FromBody] UpdateStatusDto dto)
        {
            var err = await _svc.UpdateCustomerStatusAsync(companyId, id, dto.Status, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Status updated."));
        }

        [HttpDelete("customers/{id}")]
        public async Task<IActionResult> DeleteCustomer(int companyId, int id)
        {
            var err = await _svc.DeleteCustomerAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Customer deleted."));
        }

        [HttpPost("customers/bulk-upload")]
        public async Task<IActionResult> BulkUploadCustomers(int companyId, [FromBody] List<SaveCustomerDto> dtos)
        {
            int recordsInserted = 0;
            var errors = new List<string>();
            foreach (var dto in dtos)
            {
                var (_, err) = await _svc.SaveCustomerAsync(companyId, 0, dto, GetUserId());
                if (!string.IsNullOrEmpty(err)) errors.Add($"Row error for {dto.CustomerName}: {err}");
                else recordsInserted++;
            }
            return Ok(ApiResponse<object>.Ok(new { inserted = recordsInserted, errors }, "Customer bulk upload completed."));
        }

        // ====================================================================
        // CUSTOMER ADDRESSES
        // ====================================================================

        [HttpGet("customers/{customerId}/addresses")]
        public async Task<IActionResult> GetCustomerAddresses(int companyId, int customerId)
        {
            var items = await _svc.GetCustomerAddressesAsync(companyId, customerId);
            return Ok(ApiResponse<IEnumerable<CustomerAddressDto>>.Ok(items));
        }

        [HttpGet("customers/{customerId}/addresses/{addressId}")]
        public async Task<IActionResult> GetCustomerAddressById(int companyId, int customerId, int addressId)
        {
            var item = await _svc.GetCustomerAddressByIdAsync(companyId, customerId, addressId);
            if (item == null) return NotFound(ApiResponse<string>.Fail("Address not found."));
            return Ok(ApiResponse<CustomerAddressDto>.Ok(item));
        }

        [HttpPost("customers/{customerId}/addresses")]
        public async Task<IActionResult> AddCustomerAddress(int companyId, int customerId, [FromBody] SaveCustomerAddressDto dto)
        {
            dto.CustomerId = customerId;
            var (newId, err) = await _svc.SaveCustomerAddressAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "Address added."));
        }

        [HttpPut("customers/{customerId}/addresses/{addressId}")]
        public async Task<IActionResult> UpdateCustomerAddress(int companyId, int customerId, int addressId, [FromBody] SaveCustomerAddressDto dto)
        {
            dto.CustomerId = customerId;
            var (_, err) = await _svc.SaveCustomerAddressAsync(companyId, addressId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(addressId, "Address updated."));
        }

        [HttpDelete("customers/{customerId}/addresses/{addressId}")]
        public async Task<IActionResult> DeleteCustomerAddress(int companyId, int customerId, int addressId)
        {
            var err = await _svc.DeleteCustomerAddressAsync(companyId, customerId, addressId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Address deleted."));
        }

        [HttpPut("customers/{customerId}/addresses/{addressId}/set-default-billing")]
        public async Task<IActionResult> SetCustomerAddressDefaultBilling(int companyId, int customerId, int addressId)
        {
            var err = await _svc.SetCustomerAddressDefaultBillingAsync(companyId, customerId, addressId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return NotFound(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Default billing set."));
        }

        [HttpPut("customers/{customerId}/addresses/{addressId}/set-default-shipping")]
        public async Task<IActionResult> SetCustomerAddressDefaultShipping(int companyId, int customerId, int addressId)
        {
            var err = await _svc.SetCustomerAddressDefaultShippingAsync(companyId, customerId, addressId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return NotFound(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Default shipping set."));
        }

        // ====================================================================
        // DEALERS
        // ====================================================================

        [HttpGet("dealers")]
        public async Task<IActionResult> GetAllDealers(int companyId, [FromQuery] string search, [FromQuery] string status, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllDealersAsync(companyId, search, status, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items, totalCount }));
        }

        [HttpGet("dealers/{id}")]
        public async Task<IActionResult> GetDealerById(int companyId, int id)
        {
            var (dealer, addresses, credit) = await _svc.GetDealerByIdAsync(companyId, id);
            if (dealer == null) return NotFound(ApiResponse<string>.Fail("Dealer not found."));
            return Ok(ApiResponse<object>.Ok(new { dealer, addresses, credit }));
        }

        [HttpPost("dealers")]
        public async Task<IActionResult> CreateDealer(int companyId, [FromBody] SaveDealerDto dto)
        {
            var (newId, err) = await _svc.SaveDealerAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "Dealer created successfully."));
        }

        [HttpPut("dealers/{id}")]
        public async Task<IActionResult> UpdateDealer(int companyId, int id, [FromBody] SaveDealerDto dto)
        {
            var (_, err) = await _svc.SaveDealerAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(id, "Dealer updated successfully."));
        }

        [HttpPut("dealers/{id}/status")]
        public async Task<IActionResult> UpdateDealerStatus(int companyId, int id, [FromBody] UpdateStatusDto dto)
        {
            var err = await _svc.UpdateDealerStatusAsync(companyId, id, dto.Status, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Status updated."));
        }

        [HttpDelete("dealers/{id}")]
        public async Task<IActionResult> DeleteDealer(int companyId, int id)
        {
            var err = await _svc.DeleteDealerAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Dealer deleted."));
        }

        [HttpPost("dealers/bulk-upload")]
        public async Task<IActionResult> BulkUploadDealers(int companyId, [FromBody] List<SaveDealerDto> dtos)
        {
            int recordsInserted = 0;
            var errors = new List<string>();
            foreach (var dto in dtos)
            {
                var (_, err) = await _svc.SaveDealerAsync(companyId, 0, dto, GetUserId());
                if (!string.IsNullOrEmpty(err)) errors.Add($"Row error for {dto.DealerName}: {err}");
                else recordsInserted++;
            }
            return Ok(ApiResponse<object>.Ok(new { inserted = recordsInserted, errors }, "Dealer bulk upload completed."));
        }

        // ====================================================================
        // DEALER ADDRESSES
        // ====================================================================

        [HttpGet("dealers/{dealerId}/addresses")]
        public async Task<IActionResult> GetDealerAddresses(int companyId, int dealerId)
        {
            var items = await _svc.GetDealerAddressesAsync(companyId, dealerId);
            return Ok(ApiResponse<IEnumerable<DealerAddressDto>>.Ok(items));
        }

        [HttpGet("dealers/{dealerId}/addresses/{addressId}")]
        public async Task<IActionResult> GetDealerAddressById(int companyId, int dealerId, int addressId)
        {
            var item = await _svc.GetDealerAddressByIdAsync(companyId, dealerId, addressId);
            if (item == null) return NotFound(ApiResponse<string>.Fail("Address not found."));
            return Ok(ApiResponse<DealerAddressDto>.Ok(item));
        }

        [HttpPost("dealers/{dealerId}/addresses")]
        public async Task<IActionResult> AddDealerAddress(int companyId, int dealerId, [FromBody] SaveDealerAddressDto dto)
        {
            dto.DealerId = dealerId;
            var (newId, err) = await _svc.SaveDealerAddressAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "Address added."));
        }

        [HttpPut("dealers/{dealerId}/addresses/{addressId}")]
        public async Task<IActionResult> UpdateDealerAddress(int companyId, int dealerId, int addressId, [FromBody] SaveDealerAddressDto dto)
        {
            dto.DealerId = dealerId;
            var (_, err) = await _svc.SaveDealerAddressAsync(companyId, addressId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(addressId, "Address updated."));
        }

        [HttpDelete("dealers/{dealerId}/addresses/{addressId}")]
        public async Task<IActionResult> DeleteDealerAddress(int companyId, int dealerId, int addressId)
        {
            var err = await _svc.DeleteDealerAddressAsync(companyId, dealerId, addressId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Address deleted."));
        }

        [HttpPut("dealers/{dealerId}/addresses/{addressId}/set-default-billing")]
        public async Task<IActionResult> SetDealerAddressDefaultBilling(int companyId, int dealerId, int addressId)
        {
            var err = await _svc.SetDealerAddressDefaultBillingAsync(companyId, dealerId, addressId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return NotFound(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Default billing set."));
        }

        [HttpPut("dealers/{dealerId}/addresses/{addressId}/set-default-shipping")]
        public async Task<IActionResult> SetDealerAddressDefaultShipping(int companyId, int dealerId, int addressId)
        {
            var err = await _svc.SetDealerAddressDefaultShippingAsync(companyId, dealerId, addressId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return NotFound(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Default shipping set."));
        }

        // ====================================================================
        // DEALER PRICING
        // ====================================================================

        [HttpGet("dealers/{id}/pricing")]
        public async Task<IActionResult> GetDealerPricing(int companyId, int id)
        {
            var data = await _svc.GetDealerPricingAsync(companyId, id);
            return Ok(ApiResponse<IEnumerable<DealerPricingDto>>.Ok(data));
        }

        [HttpPost("dealers/{id}/pricing")]
        public async Task<IActionResult> SaveDealerPricing(int companyId, int id, [FromBody] SaveDealerPricingDto dto)
        {
            dto.DealerId = id;
            var err = await _svc.SaveDealerPricingAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Dealer pricing saved."));
        }

        [HttpGet("dealers/{id}/pricing-history")]
        public async Task<IActionResult> GetDealerPricingHistory(int companyId, int id)
        {
            var data = await _svc.GetDealerPricingHistoryAsync(companyId, id);
            return Ok(ApiResponse<IEnumerable<DealerPricingHistoryDto>>.Ok(data));
        }

        // ====================================================================
        // DEALER CREDIT & LEDGER
        // ====================================================================

        [HttpGet("dealers/{id}/credit-summary")]
        public async Task<IActionResult> GetDealerCreditSummary(int companyId, int id)
        {
            var data = await _svc.GetDealerCreditSummaryAsync(companyId, id);
            return Ok(ApiResponse<DealerCreditDto>.Ok(data));
        }

        [HttpPut("dealers/{id}/credit-limit")]
        [HttpPost("dealers/{id}/credit-limit")]
        public async Task<IActionResult> UpdateDealerCreditLimit(int companyId, int id, [FromBody] DealerCreditDto dto)
        {
            var err = await _svc.UpdateDealerCreditAsync(companyId, id, dto.CreditLimit, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Credit limit updated."));
        }

        [HttpGet("dealers/{id}/credit-history")]
        public async Task<IActionResult> GetDealerCreditHistory(int companyId, int id)
        {
            var data = await _svc.GetDealerCreditHistoryAsync(companyId, id);
            return Ok(ApiResponse<IEnumerable<DealerCreditHistoryDto>>.Ok(data));
        }

        [HttpPost("dealers/{id}/ledger")]
        public async Task<IActionResult> AddDealerLedgerEntry(int companyId, int id, [FromBody] AddDealerLedgerDto dto)
        {
            dto.DealerId = id;
            var err = await _svc.AddDealerLedgerEntryAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<object>.Ok(null, "Ledger entry added successfully."));
        }

        [HttpGet("dealers/{id}/ledger")]
        public async Task<IActionResult> GetDealerLedger(int companyId, int id)
        {
            var data = await _svc.GetDealerLedgerAsync(companyId, id);
            return Ok(ApiResponse<IEnumerable<DealerLedgerDto>>.Ok(data));
        }

        [HttpGet("dealers/{id}/ledger-summary")]
        public async Task<IActionResult> GetDealerLedgerSummary(int companyId, int id)
        {
            var data = await _svc.GetDealerLedgerSummaryAsync(companyId, id);
            return Ok(ApiResponse<DealerLedgerSummaryDto>.Ok(data));
        }

        // ====================================================================
        // OUTSTANDING TRACKING
        // ====================================================================

        [HttpGet("dealers/outstanding")]
        public async Task<IActionResult> GetOutstandingReport(int companyId)
        {
            var data = await _svc.GetOutstandingReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<OutstandingReportDto>>.Ok(data));
        }

        [HttpGet("dealers/outstanding/{id}")]
        public async Task<IActionResult> GetDealerOutstandingDetail(int companyId, int id)
        {
            var data = await _svc.GetDealerOutstandingDetailAsync(companyId, id);
            if (data == null) return NotFound(ApiResponse<string>.Fail("Dealer outstanding details not found."));
            return Ok(ApiResponse<OutstandingReportDto>.Ok(data));
        }

        // ====================================================================
        // DASHBOARDS & REPORTS
        // ====================================================================

        [HttpGet("dashboard/customer-dealer")]
        public async Task<IActionResult> GetCustomerDealerDashboard(int companyId)
        {
            var metrics = await _svc.GetDashboardMetricsAsync(companyId);
            var customerGrowth = await _svc.GetCustomerGrowthChartAsync(companyId);
            var dealerGrowth = await _svc.GetDealerGrowthChartAsync(companyId);
            var outstandingTrend = await _svc.GetOutstandingTrendChartAsync(companyId);
            var topDealers = await _svc.GetTopDealersAsync(companyId);
            var topCustomers = await _svc.GetTopCustomersAsync(companyId);

            return Ok(ApiResponse<object>.Ok(new {
                Metrics = metrics,
                CustomerGrowth = customerGrowth,
                DealerGrowth = dealerGrowth,
                OutstandingTrend = outstandingTrend,
                TopDealers = topDealers,
                TopCustomers = topCustomers
            }));
        }

        [HttpGet("reports/customers")]
        public async Task<IActionResult> GetCustomerReport(
            int companyId,
            [FromQuery] int? customerId,
            [FromQuery] string city,
            [FromQuery] string state,
            [FromQuery] string status,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var filter = new CommerceReportFilterDto
            {
                CustomerId = customerId,
                City = city,
                State = state,
                Status = status,
                FromDate = fromDate,
                ToDate = toDate
            };
            var data = await _svc.GetCustomerReportAsync(companyId, filter);
            return Ok(ApiResponse<IEnumerable<CustomerDto>>.Ok(data));
        }

        [HttpGet("reports/dealers")]
        public async Task<IActionResult> GetDealerReport(
            int companyId,
            [FromQuery] int? dealerId,
            [FromQuery] string city,
            [FromQuery] string state,
            [FromQuery] string status,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var filter = new CommerceReportFilterDto
            {
                DealerId = dealerId,
                City = city,
                State = state,
                Status = status,
                FromDate = fromDate,
                ToDate = toDate
            };
            var data = await _svc.GetDealerReportAsync(companyId, filter);
            return Ok(ApiResponse<IEnumerable<DealerDto>>.Ok(data));
        }

        [HttpGet("reports/outstanding")]
        public async Task<IActionResult> GetOutstandingReport(
            int companyId,
            [FromQuery] int? dealerId,
            [FromQuery] string city,
            [FromQuery] string state,
            [FromQuery] string status,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var filter = new CommerceReportFilterDto
            {
                DealerId = dealerId,
                City = city,
                State = state,
                Status = status,
                FromDate = fromDate,
                ToDate = toDate
            };
            var data = await _svc.GetOutstandingReportAsync(companyId, filter);
            return Ok(ApiResponse<IEnumerable<OutstandingReportDto>>.Ok(data));
        }

        [HttpGet("reports/dealer-pricing")]
        public async Task<IActionResult> GetDealerPricingReport(
            int companyId,
            [FromQuery] int? dealerId,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate)
        {
            var filter = new CommerceReportFilterDto
            {
                DealerId = dealerId,
                FromDate = fromDate,
                ToDate = toDate
            };
            var data = await _svc.GetDealerPricingReportAsync(companyId, filter);
            return Ok(ApiResponse<IEnumerable<DealerPricingDto>>.Ok(data));
        }
    }
}
