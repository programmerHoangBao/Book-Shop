using back_end.Data;
using back_end.DTOs;
using back_end.DTOs.Stores.Requests;
using back_end.DTOs.Stores.Responses;
using back_end.Entities;
using back_end.Enums;
using back_end.Exceptions;
using back_end.Records;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using System.Data;

namespace back_end.Repositories.Implements;

public class InventoryMovementRepository(DatabaseContext context) : IInventoryMovementRepository
{
    public Task<InventoryMovementResponse> RecordAsync(
        Guid storeId, Guid inventoryId, Guid userId, TransactionType type, StockMovementRequest request)
    {
        return WriteAsync(request.RequestId, async () =>
        {
            var inventory = await GetActiveInventoryAsync(storeId, inventoryId);
            var movement = inventory.RecordMovement(type, request.Quantity, userId, request.Reason.Trim());
            movement.Id = request.RequestId;
            context.InventoryTransactions.Add(movement);
            return movement;
        });
    }

    public Task<InventoryMovementResponse> DispatchAsync(
        Guid storeId, Guid inventoryId, Guid userId, StockTransferRequest request)
    {
        return WriteAsync(request.RequestId, async () =>
        {
            var source = await GetActiveInventoryAsync(storeId, inventoryId);
            if (!await context.Stores.AnyAsync(store => store.Id == request.DestinationStoreId && !store.IsDeleted))
                throw new BusinessException(ErrorRecord.StoreNotFound);

            var destination = await context.Inventories
                .Where(item => item.StoreId == request.DestinationStoreId && item.BookId == source.BookId && !item.IsDeleted)
                .OrderBy(item => item.Id).FirstOrDefaultAsync();
            if (destination == null)
            {
                destination = new InventoryEntity { StoreId = request.DestinationStoreId, BookId = source.BookId };
                context.Inventories.Add(destination);
            }

            var sent = source.RecordMovement(TransactionType.TransferOut, request.Quantity, userId, request.Reason.Trim());
            sent.Id = request.RequestId;
            sent.TransferId = request.RequestId;
            sent.CounterpartyStoreId = destination.StoreId;
            var pending = destination.RecordMovement(TransactionType.TransferPending, request.Quantity, userId, sent.Reason);
            pending.TransferId = sent.TransferId;
            pending.CounterpartyStoreId = storeId;
            context.InventoryTransactions.AddRange(sent, pending);
            return sent;
        });
    }

    public Task<InventoryMovementResponse> ReceiveAsync(Guid storeId, Guid transferId, Guid userId)
    {
        return WriteAsync(null, async () =>
        {
            var entries = await context.InventoryTransactions.Include(movement => movement.Inventory)
                .Where(movement => movement.TransferId == transferId && !movement.IsDeleted &&
                    movement.Inventory!.StoreId == storeId && !movement.Inventory.IsDeleted &&
                    !movement.Inventory.Store!.IsDeleted &&
                    (movement.TransactionType == TransactionType.TransferPending ||
                     movement.TransactionType == TransactionType.TransferReceived))
                .ToListAsync();
            var received = entries.SingleOrDefault(movement => movement.TransactionType == TransactionType.TransferReceived);
            if (received != null)
                return received;

            var pending = entries.SingleOrDefault(movement => movement.TransactionType == TransactionType.TransferPending)
                ?? throw new BusinessException(ErrorRecord.NotFound);
            received = pending.Inventory!.RecordMovement(
                TransactionType.TransferReceived, pending.Quantity, userId, pending.Reason);
            received.TransferId = transferId;
            received.CounterpartyStoreId = pending.CounterpartyStoreId;
            context.InventoryTransactions.Add(received);
            return received;
        });
    }

    private async Task<InventoryEntity> GetActiveInventoryAsync(Guid storeId, Guid inventoryId) =>
        await context.Inventories.SingleOrDefaultAsync(item => item.Id == inventoryId && item.StoreId == storeId &&
            !item.IsDeleted && !item.Book!.IsDeleted && !item.Store!.IsDeleted)
        ?? throw new BusinessException(ErrorRecord.NotFound);

    private async Task<InventoryMovementResponse> WriteAsync(
        Guid? requestId, Func<Task<InventoryTransactionEntity>> apply)
    {
        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            if (requestId.HasValue && await context.InventoryTransactions.AnyAsync(row => row.Id == requestId))
                throw new BusinessException(ErrorRecord.InventoryRequestAlreadyUsed);
            var movement = await apply();
            await context.SaveChangesAsync();
            await transaction.CommitAsync();
            return InventoryMovementResponse.From(movement);
        }
        catch (Exception exception) when (exception.GetBaseException() is PostgresException
            { SqlState: PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected or PostgresErrorCodes.UniqueViolation })
        {
            throw new BusinessException(ErrorRecord.InventoryConflict);
        }
    }

    public async Task<PaginationResponse<InventoryMovementResponse>> GetHistoryAsync(
        Guid storeId, Guid? bookId, Guid? transactionId, Guid? transferId, int pageNumber, int pageSize)
    {
        var query = context.InventoryTransactions.AsNoTracking()
            .Where(movement => !movement.IsDeleted && movement.Inventory!.StoreId == storeId);
        if (bookId.HasValue)
            query = query.Where(movement => movement.Inventory!.BookId == bookId);
        if (transactionId.HasValue)
            query = query.Where(movement => movement.Id == transactionId);
        if (transferId.HasValue)
            query = query.Where(movement => movement.TransferId == transferId);

        int total = await query.CountAsync();
        var movements = await query.Include(movement => movement.Inventory)
            .OrderByDescending(movement => movement.CreatedAt).ThenByDescending(movement => movement.Id)
            .Skip((pageNumber - 1) * pageSize).Take(pageSize).ToListAsync();

        return new PaginationResponse<InventoryMovementResponse>
        {
            Items = movements.Select(InventoryMovementResponse.From).ToList(),
            CurrentPage = pageNumber,
            PageSize = pageSize,
            TotalItems = total,
            TotalPages = (int)Math.Ceiling((double)total / pageSize)
        };
    }
}
