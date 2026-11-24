#nullable disable

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase5OrderServices : IPhase5OrderServices
    {
        private readonly IPhase5OrderRepositories _repo;
        private readonly IPhase4CommerceRepositories _phase4Repo;
        private readonly IPhase8InventoryServices _inventoryService;

        public Phase5OrderServices(IPhase5OrderRepositories repo, IPhase4CommerceRepositories phase4Repo, IPhase8InventoryServices inventoryService)
        {
            _repo = repo;
            _phase4Repo = phase4Repo;
            _inventoryService = inventoryService;
        }

        // ── ORDERS ───────────────────────────────────────────────────────────

        public async Task<(int Id, string OrderNumber, string Error)> SaveOrderAsync(int companyId, int id, SaveOrderDto dto, int userId)
        {
            // Perform credit check if saving order as Approved directly
            if (dto.OrderStatus == "Approved")
            {
                if (dto.OrderType == "Dealer Order" && dto.PaymentMode == "Dealer Credit" && dto.DealerId.HasValue)
                {
                    var summary = await _phase4Repo.GetDealerCreditSummaryAsync(companyId, dto.DealerId.Value);
                    if (summary != null && summary.AvailableCredit < dto.NetAmount)
                    {
                        return (0, null, $"Dealer has insufficient available credit. Available Credit: {summary.AvailableCredit:0.00}, Order Net Amount: {dto.NetAmount:0.00}");
                    }
                }
            }

            var result = await _repo.SaveOrderAsync(companyId, id, dto, userId);

            if (result.Error == null && dto.OrderStatus == "Approved")
            {
                // Add to dealer ledger
                if (dto.OrderType == "Dealer Order" && dto.PaymentMode == "Dealer Credit" && dto.DealerId.HasValue)
                {
                    var ledgerDto = new AddDealerLedgerDto
                    {
                        DealerId = dto.DealerId.Value,
                        TransactionDate = DateTime.Now,
                        TransactionType = "Sales Order",
                        ReferenceNo = result.OrderNumber,
                        DebitAmount = dto.NetAmount,
                        CreditAmount = 0,
                        Remarks = "Order approved on creation: " + result.OrderNumber
                    };
                    await _phase4Repo.AddDealerLedgerEntryAsync(companyId, ledgerDto, userId);
                }
            }

            if (result.Error == null && id == 0)
            {
                try
                {
                    await _inventoryService.ReserveOrderStockAsync(companyId, result.Id, result.OrderNumber, dto.Items, dto.WarehouseId, userId);
                }
                catch (Exception ex)
                {
                    return (result.Id, result.OrderNumber, "Order saved, but stock reservation failed: " + ex.Message);
                }
            }

            return result;
        }

        public async Task<OrderDto> GetOrderByIdAsync(int companyId, int id)
        {
            return await _repo.GetOrderByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<OrderDto> Items, int TotalCount)> GetAllOrdersAsync(int companyId, string search, string status, string orderType, int? customerId, int? dealerId, int page, int pageSize)
        {
            return await _repo.GetAllOrdersAsync(companyId, search, status, orderType, customerId, dealerId, page, pageSize);
        }

        public async Task<string> UpdateOrderStatusAsync(int companyId, int id, string status, string remarks, int userId)
        {
            var order = await _repo.GetOrderByIdAsync(companyId, id);
            if (order == null) return "Order not found.";

            if (order.OrderStatus == status) return null; // No change

            // If changing to Approved, check and update credit/ledger
            if (status == "Approved")
            {
                if (order.OrderType == "Dealer Order" && order.PaymentMode == "Dealer Credit" && order.DealerId.HasValue)
                {
                    var summary = await _phase4Repo.GetDealerCreditSummaryAsync(companyId, order.DealerId.Value);
                    if (summary != null && summary.AvailableCredit < order.NetAmount)
                    {
                        return $"Dealer has insufficient available credit. Available Credit: {summary.AvailableCredit:0.00}, Order Net Amount: {order.NetAmount:0.00}";
                    }

                    // Debit Dealer Credit
                    var ledgerDto = new AddDealerLedgerDto
                    {
                        DealerId = order.DealerId.Value,
                        TransactionDate = DateTime.Now,
                        TransactionType = "Sales Order",
                        ReferenceNo = order.OrderNumber,
                        DebitAmount = order.NetAmount,
                        CreditAmount = 0,
                        Remarks = string.IsNullOrEmpty(remarks) ? $"Order approved: {order.OrderNumber}" : remarks
                    };
                    var ledgerError = await _phase4Repo.AddDealerLedgerEntryAsync(companyId, ledgerDto, userId);
                    if (!string.IsNullOrEmpty(ledgerError))
                    {
                        return "Failed to update dealer credit ledger: " + ledgerError;
                    }
                }
            }
            // If changing from Approved/Processing/Partially Dispatched to Cancelled/Rejected, refund credit
            else if ((status == "Cancelled" || status == "Rejected") && 
                     (order.OrderStatus == "Approved" || order.OrderStatus == "Processing" || order.OrderStatus == "Partially Dispatched"))
            {
                if (order.OrderType == "Dealer Order" && order.PaymentMode == "Dealer Credit" && order.DealerId.HasValue)
                {
                    // Refund Dealer Credit
                    var ledgerDto = new AddDealerLedgerDto
                    {
                        DealerId = order.DealerId.Value,
                        TransactionDate = DateTime.Now,
                        TransactionType = "Credit Note",
                        ReferenceNo = order.OrderNumber,
                        DebitAmount = 0,
                        CreditAmount = order.NetAmount,
                        Remarks = $"Order cancelled/rejected: credit refund for {order.OrderNumber}. " + remarks
                    };
                    await _phase4Repo.AddDealerLedgerEntryAsync(companyId, ledgerDto, userId);
                }
            }

            return await _repo.UpdateOrderStatusAsync(companyId, id, status, remarks, userId);
        }

        // ── DISPATCHES ───────────────────────────────────────────────────────

        public async Task<(int Id, string DispatchNumber, string Error)> SaveDispatchAsync(int companyId, int id, SaveDispatchDto dto, int userId)
        {
            // Fetch order to validate quantities
            var order = await _repo.GetOrderByIdAsync(companyId, dto.OrderId);
            if (order == null) return (0, null, "Order not found.");

            // Calculate previously dispatched quantities per item
            var dispatchedQuantities = new Dictionary<(int ProductId, int? VariantId), int>();
            foreach (var d in order.Dispatches)
            {
                var fullDispatch = await _repo.GetDispatchByIdAsync(companyId, d.Id);
                if (fullDispatch != null && fullDispatch.Status != "Cancelled")
                {
                    foreach (var di in fullDispatch.Items)
                    {
                        var key = (di.ProductId, di.VariantId);
                        if (dispatchedQuantities.ContainsKey(key))
                            dispatchedQuantities[key] += di.QuantityDispatched;
                        else
                            dispatchedQuantities[key] = di.QuantityDispatched;
                    }
                }
            }

            // Validate current dispatch against remaining quantities ordered
            foreach (var item in dto.Items)
            {
                var key = (item.ProductId, item.VariantId);
                var orderItem = order.Items.FirstOrDefault(oi => oi.ProductId == item.ProductId && oi.VariantId == item.VariantId);
                if (orderItem == null)
                {
                    return (0, null, $"Product/Variant is not part of this order.");
                }

                int prevQty = dispatchedQuantities.ContainsKey(key) ? dispatchedQuantities[key] : 0;
                int remaining = orderItem.Quantity - prevQty;
                if (item.QuantityDispatched > remaining)
                {
                    return (0, null, $"Cannot dispatch {item.QuantityDispatched} units of product (ID: {item.ProductId}). Remaining to dispatch is {remaining}.");
                }
            }

            // Save the Dispatch Header and Line Items
            var result = await _repo.SaveDispatchAsync(companyId, id, dto, userId);
            if (result.Error != null) return result;

            // Recalculate total quantities to determine if Order Status should auto-update
            int totalDispatchedSoFar = 0;
            // Fetch all active dispatches including the new one
            var freshOrder = await _repo.GetOrderByIdAsync(companyId, dto.OrderId);
            foreach (var d in freshOrder.Dispatches)
            {
                var fullDispatch = await _repo.GetDispatchByIdAsync(companyId, d.Id);
                if (fullDispatch != null && fullDispatch.Status != "Cancelled")
                {
                    totalDispatchedSoFar += fullDispatch.Items.Sum(i => i.QuantityDispatched);
                }
            }

            int totalOrdered = freshOrder.Items.Sum(i => i.Quantity);
            string newOrderStatus = totalDispatchedSoFar >= totalOrdered ? "Dispatched" : "Partially Dispatched";

            await _repo.UpdateOrderStatusAsync(companyId, dto.OrderId, newOrderStatus, $"System auto-updated status to {newOrderStatus} after creating dispatch {result.DispatchNumber}.", userId);

            return result;
        }

        public async Task<string> DeleteDispatchAsync(int companyId, int id, int userId)
        {
            var dispatch = await _repo.GetDispatchByIdAsync(companyId, id);
            if (dispatch == null) return "Dispatch not found.";

            var error = await _repo.DeleteDispatchAsync(companyId, id, userId);
            if (!string.IsNullOrEmpty(error)) return error;

            // Recalculate remaining dispatches for the associated order
            var order = await _repo.GetOrderByIdAsync(companyId, dispatch.OrderId);
            if (order != null)
            {
                int totalOrdered = order.Items?.Sum(i => i.Quantity) ?? 0;
                int totalDispatched = 0;

                // Sum all active dispatches
                if (order.Dispatches != null)
                {
                    foreach (var d in order.Dispatches.Where(d => d.Status != "Cancelled" && d.Id != id))
                    {
                        if (d.Items != null)
                        {
                            totalDispatched += d.Items.Sum(i => i.QuantityDispatched);
                        }
                    }
                }

                string targetStatus = "Approved";
                if (totalDispatched > 0 && totalDispatched < totalOrdered)
                {
                    targetStatus = "Partially Dispatched";
                }
                else if (totalDispatched >= totalOrdered)
                {
                    targetStatus = "Dispatched";
                }

                if (order.OrderStatus != targetStatus)
                {
                    await _repo.UpdateOrderStatusAsync(companyId, order.Id, targetStatus, "Order status auto-updated upon dispatch deletion.", userId);
                }
            }

            return null;
        }

        public async Task<DispatchHeaderDto> GetDispatchByIdAsync(int companyId, int id)
        {
            return await _repo.GetDispatchByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<DispatchHeaderDto> Items, int TotalCount)> GetAllDispatchesAsync(int companyId, string search, string status, int? orderId, int page, int pageSize)
        {
            return await _repo.GetAllDispatchesAsync(companyId, search, status, orderId, page, pageSize);
        }

        // ── RETURNS ──────────────────────────────────────────────────────────

        public async Task<(int Id, string ReturnNumber, string Error)> SaveReturnAsync(int companyId, int id, SaveReturnDto dto, int userId)
        {
            // Fetch order to validate return quantities
            var order = await _repo.GetOrderByIdAsync(companyId, dto.OrderId);
            if (order == null) return (0, null, "Order not found.");

            if (id == 0) // Validations apply to new returns mostly
            {
                // Verify return item quantities
                foreach (var item in dto.Items)
                {
                    var orderItem = order.Items.FirstOrDefault(oi => oi.ProductId == item.ProductId && oi.VariantId == item.VariantId);
                    if (orderItem == null)
                        return (0, null, $"Product {item.ProductId} is not part of this order.");

                    if (item.QuantityReturned > orderItem.Quantity)
                        return (0, null, $"Cannot return more quantity than ordered for product {item.ProductId}.");
                }
            }

            return await _repo.SaveReturnAsync(companyId, id, dto, userId);
        }

        public async Task<ReturnDto> GetReturnByIdAsync(int companyId, int id)
        {
            return await _repo.GetReturnByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<ReturnDto> Items, int TotalCount)> GetAllReturnsAsync(int companyId, string search, string status, int? orderId, int page, int pageSize)
        {
            return await _repo.GetAllReturnsAsync(companyId, search, status, orderId, page, pageSize);
        }

        public async Task<string> UpdateReturnStatusAsync(int companyId, int id, string status, string remarks, int userId)
        {
            var ret = await _repo.GetReturnByIdAsync(companyId, id);
            if (ret == null) return "Return not found.";

            // If we are updating an approved return to approved, just skip.
            // The SP handles inventory restock and ledger comments if it's a new approval.
            return await _repo.UpdateReturnStatusAsync(companyId, id, status, remarks, userId);
        }

        // ── REPORTS ──────────────────────────────────────────────────────────

        public async Task<IEnumerable<OrderReportItemDto>> GetOrderReportAsync(int companyId, DateTime? startDate, DateTime? endDate, string status, string orderType)
        {
            return await _repo.GetOrderReportAsync(companyId, startDate, endDate, status, orderType);
        }

        public async Task<IEnumerable<DispatchReportItemDto>> GetDispatchReportAsync(int companyId, DateTime? startDate, DateTime? endDate, string status)
        {
            return await _repo.GetDispatchReportAsync(companyId, startDate, endDate, status);
        }

        public async Task<IEnumerable<RevenueReportItemDto>> GetRevenueReportAsync(int companyId, DateTime? startDate, DateTime? endDate)
        {
            return await _repo.GetRevenueReportAsync(companyId, startDate, endDate);
        }

        public async Task<OrderDashboardDto> GetOrderDashboardAsync(int companyId)
        {
            return await _repo.GetOrderDashboardAsync(companyId);
        }
    }
}
