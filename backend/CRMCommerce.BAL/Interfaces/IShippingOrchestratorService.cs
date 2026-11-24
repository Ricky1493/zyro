using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IShippingOrchestratorService
    {
        Task<List<ShippingGatewayDto>> GetGatewaysWithPrioritiesAsync(int companyId);
        Task<(bool Success, string Message)> UpdatePrioritiesAsync(int companyId, List<GatewayPriorityUpdateDto> priorities);
        Task<SmartDispatchResponseDto> SmartDispatchAsync(int companyId, SmartDispatchRequestDto req, int userId);
    }
}
