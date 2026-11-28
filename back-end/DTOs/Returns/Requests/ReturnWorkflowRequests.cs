using System.ComponentModel.DataAnnotations;

namespace back_end.DTOs.Returns.Requests;

public sealed class RejectReturnRequest
{
    [Required, MaxLength(1000)]
    public required string Reason { get; init; }
}

public sealed class VerifyReturnRequest
{
    public required Guid ReceivingStoreId { get; init; }
    [Required, MinLength(1)]
    public required List<InspectedReturnItem> Items { get; init; }
}

public sealed class InspectedReturnItem
{
    public required Guid OrderItemId { get; init; }
    [Range(1, int.MaxValue)]
    public required int ReceivedQuantity { get; init; }
    [Range(0, int.MaxValue)]
    public required int DamagedQuantity { get; init; }
}

public sealed class RecordRefundRequest
{
    public required Guid AttemptId { get; init; }
    public required decimal Amount { get; init; }
    [Required, MaxLength(128)]
    public required string PaymentReference { get; init; }
}

public sealed class FailRefundRequest
{
    public required Guid AttemptId { get; init; }
    [Required, MaxLength(1000)]
    public required string Reason { get; init; }
}
