using back_end.DTOs;
using back_end.DTOs.Stores.Responses;
using back_end.DTOs.Stores.Requests;

namespace back_end.Services
{
    public interface IStoreInventoryService
    {
        Task<ApiResponse<InventoryMovementResponse>> IssueAsync(Guid storeId, Guid inventoryId, StockMovementRequest request);
        Task<ApiResponse<InventoryMovementResponse>> AdjustAsync(Guid storeId, Guid inventoryId, StockAdjustmentRequest request);
        Task<ApiResponse<InventoryMovementResponse>> DispatchAsync(Guid storeId, Guid inventoryId, StockTransferRequest request);
        Task<ApiResponse<InventoryMovementResponse>> ReceiveAsync(Guid storeId, Guid transferId);

        Task<ApiResponse<PaginationResponse<InventoryMovementResponse>>> GetHistoryAsync(
            Guid storeId, Guid? bookId, Guid? transactionId, Guid? transferId, int pageNumber, int pageSize);

        Task<ApiResponse<PaginationResponse<StoreInventoryBookResponse>>> GetStoreBooksAsync(
            Guid storeId,
            int pageNumber,
            int pageSize);
    }
}
