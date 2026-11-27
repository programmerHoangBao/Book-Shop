using back_end.DTOs;
using back_end.DTOs.Stores.Responses;
using back_end.DTOs.Stores.Requests;
using back_end.Enums;

namespace back_end.Repositories;

public interface IInventoryMovementRepository
{
    Task<InventoryMovementResponse> RecordAsync(
        Guid storeId, Guid inventoryId, Guid userId, TransactionType type, StockMovementRequest request);
    Task<InventoryMovementResponse> DispatchAsync(
        Guid storeId, Guid inventoryId, Guid userId, StockTransferRequest request);
    Task<InventoryMovementResponse> ReceiveAsync(Guid storeId, Guid transferId, Guid userId);

    Task<PaginationResponse<InventoryMovementResponse>> GetHistoryAsync(
        Guid storeId, Guid? bookId, Guid? transactionId, Guid? transferId, int pageNumber, int pageSize);
}
