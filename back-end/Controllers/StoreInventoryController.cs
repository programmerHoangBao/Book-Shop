using back_end.Services;
using Microsoft.AspNetCore.Authorization;
using back_end.DTOs.Stores.Requests;
using Microsoft.AspNetCore.Mvc;

namespace back_end.Controllers
{
    [ApiController]
    [Route("api/store/{storeId:guid}")]
    [Authorize(Roles = "Admin,Manager,Employee")]
    public class StoreInventoryController : ControllerBase
    {
        private readonly IStoreInventoryService _storeInventoryService;

        public StoreInventoryController(IStoreInventoryService storeInventoryService)
        {
            _storeInventoryService = storeInventoryService;
        }

        [HttpGet("inventory/history")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> GetHistoryAsync(
            Guid storeId, [FromQuery] Guid? bookId, [FromQuery] Guid? transactionId, [FromQuery] Guid? transferId,
            [FromQuery] int pageNumber = 1, [FromQuery] int pageSize = 10)
        {
            var response = await _storeInventoryService.GetHistoryAsync(storeId, bookId, transactionId, transferId, pageNumber, pageSize);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("inventory/{inventoryId:guid}/outbound")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> IssueAsync(Guid storeId, Guid inventoryId, [FromBody] StockMovementRequest request)
        {
            var response = await _storeInventoryService.IssueAsync(storeId, inventoryId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("inventory/{inventoryId:guid}/adjustments")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> AdjustAsync(Guid storeId, Guid inventoryId, [FromBody] StockAdjustmentRequest request)
        {
            var response = await _storeInventoryService.AdjustAsync(storeId, inventoryId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("inventory/{inventoryId:guid}/transfers")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> DispatchAsync(Guid storeId, Guid inventoryId, [FromBody] StockTransferRequest request)
        {
            var response = await _storeInventoryService.DispatchAsync(storeId, inventoryId, request);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpPost("inventory/transfers/{transferId:guid}/receive")]
        [Authorize(Roles = "Admin,Manager")]
        public async Task<IActionResult> ReceiveAsync(Guid storeId, Guid transferId)
        {
            var response = await _storeInventoryService.ReceiveAsync(storeId, transferId);
            return StatusCode(response.HttpStatus, response);
        }

        [HttpGet("books")]
        public async Task<IActionResult> GetStoreBooksAsync(
            Guid storeId,
            [FromQuery] int pageNumber = 1,
            [FromQuery] int pageSize = 10)
        {
            var response = await _storeInventoryService.GetStoreBooksAsync(
                storeId,
                pageNumber,
                pageSize);
            return StatusCode(response.HttpStatus, response);
        }
    }
}
