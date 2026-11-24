#nullable disable

using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    // ========================================================================
    // CUSTOMERS
    // ========================================================================

    public class UpdateStatusDto
    {
        public string Status { get; set; }
    }

    public class CustomerDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CustomerCode { get; set; }
        public string CustomerName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string PanNumber { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string CompanyName { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public string Source { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
    }

    public class CustomerAddressDto
    {
        public int AddressId { get; set; }
        public int CompanyId { get; set; }
        public int CustomerId { get; set; }
        public string AddressType { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public string Landmark { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Country { get; set; }
        public string Pincode { get; set; }
        public bool IsDefaultBilling { get; set; }
        public bool IsDefaultShipping { get; set; }
        public string Status { get; set; }
    }

    public class SaveCustomerDto
    {
        public string CustomerCode { get; set; }
        public string CustomerName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string PanNumber { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public string CompanyName { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public string Source { get; set; }
        public string? Password { get; set; }
    }

    public class SaveCustomerAddressDto
    {
        public int? AddressId { get; set; }
        public int CustomerId { get; set; }
        public string AddressType { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public string Landmark { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Country { get; set; }
        public string Pincode { get; set; }
        public bool IsDefaultBilling { get; set; }
        public bool IsDefaultShipping { get; set; }
        public string Status { get; set; }
    }

    // ========================================================================
    // DEALERS
    // ========================================================================

    public class DealerDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string DealerCode { get; set; }
        public string DealerName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string PanNumber { get; set; }
        public string PaymentTerms { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public string Source { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Joined from Dealer Credit
        public decimal OutstandingAmount { get; set; }
        public decimal CreditLimit { get; set; }
        public decimal AvailableCredit { get; set; }
    }

    public class DealerAddressDto
    {
        public int AddressId { get; set; }
        public int CompanyId { get; set; }
        public int DealerId { get; set; }
        public string AddressType { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public string Landmark { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Country { get; set; }
        public string Pincode { get; set; }
        public bool IsDefaultBilling { get; set; }
        public bool IsDefaultShipping { get; set; }
        public string Status { get; set; }
    }

    public class DealerCreditDto
    {
        public int Id { get; set; }
        public int DealerId { get; set; }
        public decimal CreditLimit { get; set; }
        public decimal AvailableCredit { get; set; }
        public decimal OutstandingAmount { get; set; }
        public decimal OverdueAmount { get; set; }
        public DateTime? LastPaymentDate { get; set; }
    }

    public class DealerCreditHistoryDto
    {
        public int HistoryId { get; set; }
        public int DealerId { get; set; }
        public decimal OldCreditLimit { get; set; }
        public decimal NewCreditLimit { get; set; }
        public DateTime ChangedAt { get; set; }
        public int? ChangedBy { get; set; }
    }

    public class SaveDealerDto
    {
        public string DealerCode { get; set; }
        public string DealerName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string PanNumber { get; set; }
        public string PaymentTerms { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public string Source { get; set; }
        public string? Password { get; set; }
    }

    public class SaveDealerAddressDto
    {
        public int DealerId { get; set; }
        public string AddressType { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string GstNumber { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public string Landmark { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Country { get; set; }
        public string Pincode { get; set; }
        public bool IsDefaultBilling { get; set; }
        public bool IsDefaultShipping { get; set; }
        public string Status { get; set; }
    }

    public class DealerPricingDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int DealerId { get; set; }
        public int? ProductId { get; set; }
        public int? CategoryId { get; set; }
        public string PricingType { get; set; }
        public decimal? DiscountPercentage { get; set; }
        public decimal? FixedPrice { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string ProductName { get; set; }
        public string CategoryName { get; set; }
    }

    public class DealerPricingHistoryDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int DealerId { get; set; }
        public int? ProductId { get; set; }
        public int? CategoryId { get; set; }
        public string PricingType { get; set; }
        public decimal? DiscountPercentage { get; set; }
        public decimal? FixedPrice { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
        public string ActionType { get; set; }
        public DateTime CreatedAt { get; set; }
        public string ProductName { get; set; }
        public string CategoryName { get; set; }
    }

    public class SaveDealerPricingDto
    {
        public int DealerId { get; set; }
        public int? ProductId { get; set; }
        public int? CategoryId { get; set; }
        public string PricingType { get; set; }
        public decimal? DiscountPercentage { get; set; }
        public decimal? FixedPrice { get; set; }
        public DateTime? StartDate { get; set; }
        public DateTime? EndDate { get; set; }
    }

    public class DealerLedgerDto
    {
        public int LedgerId { get; set; }
        public int CompanyId { get; set; }
        public int DealerId { get; set; }
        public DateTime TransactionDate { get; set; }
        public string TransactionType { get; set; }
        public string ReferenceNo { get; set; }
        public decimal Debit { get; set; }
        public decimal Credit { get; set; }
        public decimal Balance { get; set; }
        public string Remarks { get; set; }
        public int? CreatedBy { get; set; }
    }

    public class DealerLedgerSummaryDto
    {
        public decimal TotalDebit { get; set; }
        public decimal TotalCredit { get; set; }
        public decimal CurrentBalance { get; set; }
    }

    public class AddDealerLedgerDto
    {
        public int DealerId { get; set; }
        public DateTime TransactionDate { get; set; }
        public string TransactionType { get; set; }
        public string ReferenceNo { get; set; }
        public decimal DebitAmount { get; set; }
        public decimal CreditAmount { get; set; }
        public string Remarks { get; set; }
    }

    // ========================================================================
    // DASHBOARDS & REPORTS
    // ========================================================================

    public class CommerceDashboardMetricsDto
    {
        public int TotalCustomers { get; set; }
        public int ActiveCustomers { get; set; }
        public int BlockedCustomers { get; set; }
        public int TotalDealers { get; set; }
        public int ActiveDealers { get; set; }
        public decimal OutstandingAmount { get; set; }
        public decimal OverdueAmount { get; set; }
        public int NewCustomersThisMonth { get; set; }
        public int NewDealersThisMonth { get; set; }
    }

    public class DashboardChartDto
    {
        public string Month { get; set; }
        public int Count { get; set; }
        public decimal Amount { get; set; }
    }

    public class CommerceReportFilterDto
    {
        public string Status { get; set; }
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }
        public int? CustomerId { get; set; }
        public int? DealerId { get; set; }
        public string City { get; set; }
        public string State { get; set; }
    }

    public class CommerceRankingDto
    {
        public int Id { get; set; }
        public string Code { get; set; }
        public string Name { get; set; }
        public decimal Value { get; set; }
    }

    public class OutstandingReportDto
    {
        public int DealerId { get; set; }
        public string DealerCode { get; set; }
        public string DealerName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public decimal CreditLimit { get; set; }
        public decimal AvailableCredit { get; set; }
        public decimal OutstandingAmount { get; set; }
        public decimal OverdueAmount { get; set; }
        public DateTime? LastPaymentDate { get; set; }
        public DateTime? LastOrderDate { get; set; }
        public int AgeingDays { get; set; }
        public string Status { get; set; }
    }
}
