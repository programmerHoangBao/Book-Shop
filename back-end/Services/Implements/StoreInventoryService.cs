using back_end.DTOs;
using back_end.DTOs.Stores.Responses;
using back_end.DTOs.Stores.Requests;
using back_end.Entities;
using back_end.Enums;
using back_end.Exceptions;
using back_end.Records;
using back_end.Repositories;

namespace back_end.Services.Implements
{
    public class StoreInventoryService : IStoreInventoryService
    {
        private readonly IBookRepository _bookRepository;
        private readonly IInventoryMovementRepository _movementRepository;
        private readonly IStoreRepository _storeRepository;
        private readonly IStoreStaffRepository _storeStaffRepository;
        private readonly ICurrentUserService _currentUserService;

        public StoreInventoryService(
            IBookRepository bookRepository,
            IInventoryMovementRepository movementRepository,
            IStoreRepository storeRepository,
            IStoreStaffRepository storeStaffRepository,
            ICurrentUserService currentUserService)
        {
            _bookRepository = bookRepository;
            _movementRepository = movementRepository;
            _storeRepository = storeRepository;
            _storeStaffRepository = storeStaffRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<InventoryMovementResponse>> IssueAsync(
            Guid storeId, Guid inventoryId, StockMovementRequest request)
        {
            ValidateMovement(inventoryId, request);
            Guid userId = await AuthorizeStoreAsync(storeId);
            var movement = await _movementRepository.RecordAsync(storeId, inventoryId, userId, TransactionType.Export, request);
            return ApiResponse<InventoryMovementResponse>.Response(MessageRecord.Success, data: movement);
        }

        public async Task<ApiResponse<InventoryMovementResponse>> AdjustAsync(
            Guid storeId, Guid inventoryId, StockAdjustmentRequest request)
        {
            if (request.Type is not (TransactionType.Damage or TransactionType.Return or TransactionType.Stocktake))
                throw new BusinessException(ErrorRecord.RequestInvalid);
            ValidateMovement(inventoryId, request, allowZero: request.Type == TransactionType.Stocktake);
            Guid userId = await AuthorizeStoreAsync(storeId);
            var movement = await _movementRepository.RecordAsync(storeId, inventoryId, userId, request.Type, request);
            return ApiResponse<InventoryMovementResponse>.Response(MessageRecord.Success, data: movement);
        }

        public async Task<ApiResponse<InventoryMovementResponse>> DispatchAsync(
            Guid storeId, Guid inventoryId, StockTransferRequest request)
        {
            ValidateMovement(inventoryId, request);
            if (request.DestinationStoreId == Guid.Empty || request.DestinationStoreId == storeId)
                throw new BusinessException(ErrorRecord.RequestInvalid);
            Guid userId = await AuthorizeStoreAsync(storeId);
            var movement = await _movementRepository.DispatchAsync(storeId, inventoryId, userId, request);
            return ApiResponse<InventoryMovementResponse>.Response(MessageRecord.Success, data: movement);
        }

        public async Task<ApiResponse<InventoryMovementResponse>> ReceiveAsync(Guid storeId, Guid transferId)
        {
            if (transferId == Guid.Empty)
                throw new BusinessException(ErrorRecord.RequestInvalid);
            Guid userId = await AuthorizeStoreAsync(storeId);
            var movement = await _movementRepository.ReceiveAsync(storeId, transferId, userId);
            return ApiResponse<InventoryMovementResponse>.Response(MessageRecord.Success, data: movement);
        }

        private static void ValidateMovement(Guid inventoryId, StockMovementRequest request, bool allowZero = false)
        {
            if (inventoryId == Guid.Empty || request.RequestId == Guid.Empty || request.Quantity < (allowZero ? 0 : 1) ||
                string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Length > 1000)
                throw new BusinessException(ErrorRecord.RequestInvalid);
        }

        private static void ValidatePage(int pageNumber, int pageSize)
        {
            if (pageNumber < 1 || pageSize < 1 || pageSize > 100 ||
                (long)(pageNumber - 1) * pageSize > int.MaxValue)
            {
                throw new BusinessException(ErrorRecord.RequestInvalid);
            }
        }

        private async Task<Guid> AuthorizeStoreAsync(Guid storeId, bool allowEmployee = false)
        {
            if (storeId == Guid.Empty)
                throw new BusinessException(ErrorRecord.RequestInvalid);
            StoreEntity? store = await _storeRepository.GetStoreByIdAsync(storeId);
            if (store == null || store.IsDeleted)
            {
                throw new BusinessException(ErrorRecord.StoreNotFound);
            }

            Guid? userId = _currentUserService.GetCurrentUserId();
            RoleUser? role = _currentUserService.GetRoleCurrentUser();
            if (!userId.HasValue || userId.Value == Guid.Empty)
            {
                throw new BusinessException(ErrorRecord.Forbidden);
            }

            if (role != RoleUser.Admin)
            {
                if ((role != RoleUser.Manager && !(allowEmployee && role == RoleUser.Employee)) ||
                    !await _storeStaffRepository.IsUserAssignedToStoreAsync(userId.Value, storeId))
                {
                    throw new BusinessException(ErrorRecord.Forbidden);
                }
            }
            return userId.Value;
        }

        public async Task<ApiResponse<PaginationResponse<InventoryMovementResponse>>> GetHistoryAsync(
            Guid storeId, Guid? bookId, Guid? transactionId, Guid? transferId, int pageNumber, int pageSize)
        {
            ValidatePage(pageNumber, pageSize);
            if (bookId == Guid.Empty || transactionId == Guid.Empty || transferId == Guid.Empty)
                throw new BusinessException(ErrorRecord.RequestInvalid);
            await AuthorizeStoreAsync(storeId);
            var page = await _movementRepository.GetHistoryAsync(storeId, bookId, transactionId, transferId, pageNumber, pageSize);
            return ApiResponse<PaginationResponse<InventoryMovementResponse>>.Response(MessageRecord.Success, data: page);
        }

        public async Task<ApiResponse<PaginationResponse<StoreInventoryBookResponse>>> GetStoreBooksAsync(
            Guid storeId, int pageNumber, int pageSize)
        {
            ValidatePage(pageNumber, pageSize);
            await AuthorizeStoreAsync(storeId, allowEmployee: true);
            var result = await _bookRepository.GetStoreInventoryBooksAsync(
                storeId,
                pageNumber,
                pageSize);

            PaginationResponse<StoreInventoryBookResponse> page = new()
            {
                CurrentPage = pageNumber,
                PageSize = pageSize,
                TotalItems = result.TotalItems,
                TotalPages = (int)Math.Ceiling((double)result.TotalItems / pageSize),
                Items = result.Inventories
                    .Where(inventory => inventory.Book != null)
                    .Select(inventory => new StoreInventoryBookResponse
                    {
                        InventoryId = inventory.Id,
                        BookId = inventory.BookId,
                        Name = inventory.Book!.Name,
                        Author = inventory.Book.Author,
                        Publisher = inventory.Book.Publisher,
                        Price = inventory.Book.Price,
                        Status = inventory.Book.Status,
                        Quantity = inventory.Quantity,
                        ReservedQuantity = inventory.ReservedQuantity,
                        AvailableQuantity = inventory.AvailableQuantity,
                        DamagedQuantity = inventory.DamagedQuantity,
                        IncomingQuantity = inventory.IncomingQuantity,
                        ImageUrls = inventory.Book.Images.Select(image => image.ImageUrl).ToList()
                    })
                    .ToList()
            };

            return ApiResponse<PaginationResponse<StoreInventoryBookResponse>>.Response(
                MessageRecord.Success,
                data: page);
        }
    }
}
