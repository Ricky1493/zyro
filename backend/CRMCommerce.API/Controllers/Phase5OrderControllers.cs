#nullable disable

using System;
using System.Collections.Generic;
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
    public class Phase5OrderControllers : ControllerBase
    {
        private readonly IPhase5OrderServices _svc;

        public Phase5OrderControllers(IPhase5OrderServices svc)
        {
            _svc = svc;
        }

        private int GetUserId()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idStr, out var id) ? id : 0;
        }

        // ====================================================================
        // ORDERS
        // ====================================================================

        [HttpGet("orders")]
        public async Task<IActionResult> GetAllOrders(
            int companyId,
            [FromQuery] string search,
            [FromQuery] string status,
            [FromQuery] string orderType,
            [FromQuery] int? customerId,
            [FromQuery] int? dealerId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllOrdersAsync(companyId, search, status, orderType, customerId, dealerId, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items, totalCount }));
        }

        [HttpGet("orders/{id:int}")]
        public async Task<IActionResult> GetOrderById(int companyId, int id)
        {
            var order = await _svc.GetOrderByIdAsync(companyId, id);
            if (order == null) return NotFound(ApiResponse<string>.Fail("Order not found."));
            return Ok(ApiResponse<OrderDto>.Ok(order));
        }

        [HttpPost("orders")]
        public async Task<IActionResult> CreateOrder(int companyId, [FromBody] SaveOrderDto dto)
        {
            var (newId, orderNumber, err) = await _svc.SaveOrderAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<object>.Ok(new { id = newId, orderNumber }, "Order created successfully."));
        }

        [HttpPut("orders/{id:int}")]
        public async Task<IActionResult> UpdateOrder(int companyId, int id, [FromBody] SaveOrderDto dto)
        {
            var (newId, orderNumber, err) = await _svc.SaveOrderAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<object>.Ok(new { id = newId, orderNumber }, "Order updated successfully."));
        }

        [HttpPut("orders/{id:int}/status")]
        public async Task<IActionResult> UpdateOrderStatus(int companyId, int id, [FromBody] UpdateStatusDto dto)
        {
            // We use UpdateStatusDto which has property Status.
            // Remarks can be passed in query parameters or we can use a custom request payload if needed.
            // Let's support an optional remarks from request body or query.
            var remarks = Request.Headers.ContainsKey("X-Status-Remarks") ? (string)Request.Headers["X-Status-Remarks"] : "";
            var err = await _svc.UpdateOrderStatusAsync(companyId, id, dto.Status, remarks, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<bool>.Ok(true, "Order status updated successfully."));
        }

        // ====================================================================
        // DISPATCH
        // ====================================================================

        [HttpGet("dispatch")]
        public async Task<IActionResult> GetAllDispatches(
            int companyId,
            [FromQuery] string search,
            [FromQuery] string status,
            [FromQuery] int? orderId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllDispatchesAsync(companyId, search, status, orderId, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items, totalCount }));
        }

        [HttpGet("dispatch/{id:int}")]
        public async Task<IActionResult> GetDispatchById(int companyId, int id)
        {
            var dispatch = await _svc.GetDispatchByIdAsync(companyId, id);
            if (dispatch == null) return NotFound(ApiResponse<string>.Fail("Dispatch not found."));
            return Ok(ApiResponse<DispatchHeaderDto>.Ok(dispatch));
        }

        [HttpPost("dispatch")]
        public async Task<IActionResult> CreateDispatch(int companyId, [FromBody] SaveDispatchDto dto)
        {
            var (newId, dispatchNumber, err) = await _svc.SaveDispatchAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<object>.Ok(new { id = newId, dispatchNumber }, "Dispatch created and inventory processed successfully."));
        }

        [HttpDelete("dispatch/{id:int}")]
        public async Task<IActionResult> DeleteDispatch(int companyId, int id)
        {
            var error = await _svc.DeleteDispatchAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(error))
                return BadRequest(ApiResponse<string>.Fail(error));

            return Ok(ApiResponse<string>.Ok(null, "Dispatch deleted successfully."));
        }

        // ====================================================================
        // RETURNS
        // ====================================================================

        [HttpGet("returns")]
        public async Task<IActionResult> GetAllReturns(
            int companyId,
            [FromQuery] string search,
            [FromQuery] string status,
            [FromQuery] int? orderId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllReturnsAsync(companyId, search, status, orderId, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items, totalCount }));
        }

        [HttpGet("returns/{id:int}")]
        public async Task<IActionResult> GetReturnById(int companyId, int id)
        {
            var ret = await _svc.GetReturnByIdAsync(companyId, id);
            if (ret == null) return NotFound(ApiResponse<string>.Fail("Return not found."));
            return Ok(ApiResponse<ReturnDto>.Ok(ret));
        }

        [HttpPost("returns")]
        public async Task<IActionResult> CreateReturn(int companyId, [FromBody] SaveReturnDto dto)
        {
            var (newId, returnNumber, err) = await _svc.SaveReturnAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<object>.Ok(new { id = newId, returnNumber }, "Return request created successfully."));
        }

        public class UpdateReturnStatusRequest
        {
            public string Status { get; set; }
            public string Remarks { get; set; }
        }

        [HttpPut("returns/{id:int}/status")]
        public async Task<IActionResult> UpdateReturnStatus(int companyId, int id, [FromBody] UpdateReturnStatusRequest req)
        {
            var err = await _svc.UpdateReturnStatusAsync(companyId, id, req.Status, req.Remarks, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Return status updated successfully."));
        }

        // ====================================================================
        // REPORTS
        // ====================================================================

        [HttpGet("reports/orders")]
        public async Task<IActionResult> GetOrderReport(
            int companyId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate,
            [FromQuery] string status,
            [FromQuery] string orderType)
        {
            var items = await _svc.GetOrderReportAsync(companyId, startDate, endDate, status, orderType);
            return Ok(ApiResponse<IEnumerable<OrderReportItemDto>>.Ok(items));
        }

        [HttpGet("reports/dispatch")]
        public async Task<IActionResult> GetDispatchReport(
            int companyId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate,
            [FromQuery] string status)
        {
            var items = await _svc.GetDispatchReportAsync(companyId, startDate, endDate, status);
            return Ok(ApiResponse<IEnumerable<DispatchReportItemDto>>.Ok(items));
        }

        [HttpGet("reports/revenue")]
        public async Task<IActionResult> GetRevenueReport(
            int companyId,
            [FromQuery] DateTime? startDate,
            [FromQuery] DateTime? endDate)
        {
            var items = await _svc.GetRevenueReportAsync(companyId, startDate, endDate);
            return Ok(ApiResponse<IEnumerable<RevenueReportItemDto>>.Ok(items));
        }

        [HttpGet("reports/dashboard")]
        public async Task<IActionResult> GetOrderDashboard(int companyId)
        {
            var dashboard = await _svc.GetOrderDashboardAsync(companyId);
            return Ok(ApiResponse<OrderDashboardDto>.Ok(dashboard));
        }
    }
}
