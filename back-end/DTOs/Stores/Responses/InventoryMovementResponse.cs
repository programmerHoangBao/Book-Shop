using back_end.Entities;
using back_end.Enums;
using System.Text.Json.Serialization;

namespace back_end.DTOs.Stores.Responses;

public sealed record InventoryMovementResponse(
    Guid Id, Guid StoreId, Guid InventoryId, Guid BookId, Guid UserId,
    [property: JsonConverter(typeof(JsonStringEnumConverter<TransactionType>))] TransactionType TransactionType,
    int Quantity, int QuantityBefore, int QuantityAfter, string Reason, DateTime CreatedAt,
    Guid? TransferId, Guid? CounterpartyStoreId)
{
    public static InventoryMovementResponse From(InventoryTransactionEntity movement) => new(
        movement.Id, movement.Inventory!.StoreId, movement.InventoryId, movement.Inventory.BookId,
        movement.UserId, movement.TransactionType, movement.Quantity, movement.QuntityBefore,
        movement.QuantityAfter, movement.Reason, movement.CreatedAt, movement.TransferId, movement.CounterpartyStoreId);
}
