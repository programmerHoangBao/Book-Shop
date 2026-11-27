using back_end.Enums;
using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace back_end.DTOs.Stores.Requests;

public class StockMovementRequest
{
    public required Guid RequestId { get; init; }
    [Range(0, int.MaxValue)]
    public required int Quantity { get; init; }
    [Required, MaxLength(1000)]
    public required string Reason { get; init; }
}

public sealed class StockAdjustmentRequest : StockMovementRequest
{
    [JsonConverter(typeof(JsonStringEnumConverter<TransactionType>))]
    public required TransactionType Type { get; init; }
}

public sealed class StockTransferRequest : StockMovementRequest
{
    public required Guid DestinationStoreId { get; init; }
}
