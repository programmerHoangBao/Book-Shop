using back_end.Entities;
using back_end.Enums;

namespace back_end.DTOs.Returns.Responses;

public sealed record RefundResponse(Guid Id, RefundStatus Status, decimal Amount, string? PaymentReference,
    DateTime? StartedAt, DateTime? RefundedAt, Guid? AttemptId, string? FailureReason)
{
    public static RefundResponse? From(RefundEntity? refund, bool staff = false) => refund == null ? null :
        new(refund.Id, refund.Status, refund.RefundAmount, refund.PaymentReference, refund.StartedAt, refund.RefundedAt,
            staff ? refund.AttemptId : null, staff ? refund.FailureReason : null);
}

public sealed record RefundDestination(string BankName, string BankAccountName, string BankAccountNumber);

public sealed record ReturnWorkflowResponse(Guid ReturnRequestId, Guid OrderId, ReturnRequestStatus Status,
    PaymentStatus PaymentStatus, string? RejectionReason, DateTime? RejectedAt, DateTime? VerifiedAt,
    Guid? ReceivingStoreId, DateTime? CompletedAt, RefundResponse? Refund, RefundDestination? PayoutDestination)
{
    public static ReturnWorkflowResponse From(ReturnRequestEntity request, bool showDestination = false) => new(
        request.Id, request.OrderId, request.Status, request.Order!.PaymentStatus, request.RejectionReason,
        request.RejectedAt, request.VerifiedAt, request.ReceivingStoreId, request.CompletedAt,
        RefundResponse.From(request.RefundEntity, staff: true), showDestination && request.RefundEntity?.Status == RefundStatus.Processing
            ? new(request.BankName, request.BankAccountName, request.BankAccountNumber) : null);
}
