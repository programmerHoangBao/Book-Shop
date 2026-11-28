using back_end.Entities;
using back_end.Enums;
using back_end.Exceptions;
using back_end.Records;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using System.Data;

namespace back_end.Repositories.Implements;

public partial class ReturnRequestRepository
{
    private IQueryable<InventoryTransactionEntity> Reservations(string orderCode)
    {
        string reason = $"Reserved for order {orderCode}";
        return _context.InventoryTransactions.Where(entry => !entry.IsDeleted && entry.Quantity > 0 &&
            entry.TransactionType == TransactionType.Adjustment && entry.Reason == reason);
    }

    public Task<ReturnRequestEntity> UpdateWorkflowAsync(Guid id, Guid? staffStoreId, Action<ReturnRequestEntity> update) =>
        InTransactionAsync(id, staffStoreId, loadItems: false, request =>
        {
            update(request);
            return Task.CompletedTask;
        });

    public Task<ReturnRequestEntity> VerifyAsync(Guid id, Guid? staffStoreId, Guid receivingStoreId,
        IReadOnlyDictionary<Guid, (int Received, int Damaged)> inspection, Guid actor) =>
        InTransactionAsync(id, staffStoreId, loadItems: true, async request =>
        {
            if (!request.Verify(receivingStoreId, inspection, actor, DateTime.UtcNow)) return;
            if (!await _context.Stores.AnyAsync(s => s.Id == receivingStoreId && !s.IsDeleted))
                throw new BusinessException(ErrorRecord.StoreNotFound);
            await ReceiveItemsAsync(request, receivingStoreId, actor);
            if (request.RefundEntity != null)
                _context.Refunds.Add(request.RefundEntity);
        });

    private async Task<ReturnRequestEntity> InTransactionAsync(Guid id, Guid? staffStoreId, bool loadItems,
        Func<ReturnRequestEntity, Task> update)
    {
        await using var transaction = await _context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
        try
        {
            IQueryable<ReturnRequestEntity> query = _context.ReturnRequests.Include(r => r.Order).Include(r => r.RefundEntity);
            if (loadItems)
                query = query.Include(r => r.Order!).ThenInclude(o => o.Items)
                    .Include(r => r.Items).ThenInclude(i => i.OrderItem).AsSplitQuery();
            var request = await query.SingleOrDefaultAsync(r => r.Id == id && !r.Order!.IsDeleted)
                ?? throw new BusinessException(ErrorRecord.NotFound);
            if (staffStoreId.HasValue)
            {
                bool allowed = request.ReceivingStoreId.HasValue ? request.ReceivingStoreId == staffStoreId :
                    await Reservations(request.Order!.OrderCode).AnyAsync(entry => entry.Inventory!.StoreId == staffStoreId);
                if (!allowed) throw new BusinessException(ErrorRecord.Forbidden);
            }
            await update(request);
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();
            return request;
        }
        catch (Exception ex) when (ex.GetBaseException() is PostgresException
            { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_Refunds_PaymentReference" })
        {
            throw new BusinessException(ErrorRecord.RefundConflict);
        }
        catch (DbUpdateConcurrencyException)
        {
            throw new BusinessException(ErrorRecord.ReturnWriteConflict);
        }
        catch (Exception ex) when (ex.GetBaseException() is PostgresException
            { SqlState: PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected or PostgresErrorCodes.UniqueViolation })
        {
            throw new BusinessException(ErrorRecord.ReturnWriteConflict);
        }
        finally
        {
            _context.ChangeTracker.Clear();
        }
    }

    private async Task ReceiveItemsAsync(ReturnRequestEntity request, Guid receivingStoreId, Guid actor)
    {
        var byBook = request.Items.GroupBy(i => i.OrderItem!.BookId).ToList();
        var books = byBook.Select(group => group.Key).ToList();
        var reservations = await Reservations(request.Order!.OrderCode).Include(entry => entry.Inventory)
            .Where(entry => !entry.Inventory!.IsDeleted && books.Contains(entry.Inventory.BookId))
            .OrderByDescending(entry => entry.Inventory!.StoreId == receivingStoreId)
            .ThenBy(entry => entry.InventoryId).ThenBy(entry => entry.Id).ToListAsync();
        var destinations = await _context.Inventories.Where(i => i.StoreId == receivingStoreId &&
            !i.IsDeleted && books.Contains(i.BookId)).OrderBy(i => i.Id).ToListAsync();

        string reason = $"Return {request.Id} for order {request.Order.OrderCode}";
        foreach (var group in byBook)
        {
            long receivedQuantity = group.Sum(i => (long)i.Quantity);
            if (receivedQuantity > int.MaxValue) throw new BusinessException(ErrorRecord.InventoryConflict);
            int remaining = (int)receivedQuantity;
            // Completed orders still carry their checkout reservations. Settle the returned
            // portion before posting the physical receipt, including cross-store receipts.
            foreach (var entry in reservations.Where(e => e.Inventory!.BookId == group.Key))
            {
                int take = Math.Min(remaining, entry.Quantity);
                _context.InventoryTransactions.Add(entry.Inventory!.RecordMovement(
                    TransactionType.FulfillReservation, take, actor, reason));
                remaining -= take;
                if (remaining == 0) break;
            }
            if (remaining != 0) throw new BusinessException(ErrorRecord.InventoryConflict);

            var destination = destinations.FirstOrDefault(i => i.BookId == group.Key);
            if (destination == null)
            {
                destination = new InventoryEntity { StoreId = receivingStoreId, BookId = group.Key };
                _context.Inventories.Add(destination);
            }
            _context.InventoryTransactions.Add(destination.RecordMovement(
                TransactionType.Return, (int)receivedQuantity, actor, reason));
            int damaged = group.Sum(i => i.DamagedQuantity!.Value);
            if (damaged > 0)
                _context.InventoryTransactions.Add(destination.RecordMovement(TransactionType.Damage, damaged, actor, reason));
        }
    }
}
