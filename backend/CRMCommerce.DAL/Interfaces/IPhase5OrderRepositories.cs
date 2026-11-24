#nullable disable

using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IPhase5OrderRepositories
    {
        Task<(int Id, string OrderNumber, string Error)> SaveOrderAsync(int companyId, int id, SaveOrderDto dto, int userId);
        Task<OrderDto> GetOrderByIdAsync(int companyId, int id);
        Task<(IEnumerable<OrderDto> Items, int TotalCount)> GetAllOrdersAsync(int companyId, string search, string status, string orderType, int? customerId, int? dealerId, int page, int pageSize);
        Task<string> UpdateOrderStatusAsync(int companyId, int id, string status, string remarks, int userId);
        
        Task<(int Id, string DispatchNumber, string Error)> SaveDispatchAsync(int companyId, int id, SaveDispatchDto dto, int userId);
        Task<string> DeleteDispatchAsync(int companyId, int id, int userId);
        Task<DispatchHeaderDto> GetDispatchByIdAsync(int companyId, int id);
        Task<(IEnumerable<DispatchHeaderDto> Items, int TotalCount)> GetAllDispatchesAsync(int companyId, string search, string status, int? orderId, int page, int pageSize);

        Task<(int Id, string ReturnNumber, string Error)> SaveReturnAsync(int companyId, int id, SaveReturnDto dto, int userId);
        Task<ReturnDto> GetReturnByIdAsync(int companyId, int id);
        Task<(IEnumerable<ReturnDto> Items, int TotalCount)> GetAllReturnsAsync(int companyId, string search, string status, int? orderId, int page, int pageSize);
        Task<string> UpdateReturnStatusAsync(int companyId, int id, string status, string remarks, int userId);

        Task<IEnumerable<OrderReportItemDto>> GetOrderReportAsync(int companyId, DateTime? startDate, DateTime? endDate, string status, string orderType);
        Task<IEnumerable<DispatchReportItemDto>> GetDispatchReportAsync(int companyId, DateTime? startDate, DateTime? endDate, string status);
        Task<IEnumerable<RevenueReportItemDto>> GetRevenueReportAsync(int companyId, DateTime? startDate, DateTime? endDate);
        Task<OrderDashboardDto> GetOrderDashboardAsync(int companyId);
    }
}
