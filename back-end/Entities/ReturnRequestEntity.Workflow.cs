using back_end.Enums;
using back_end.Exceptions;
using back_end.Records;

namespace back_end.Entities;

public partial class ReturnRequestEntity
{
    public void Reject(string reason, Guid actor, DateTime now)
    {
        if (Status == ReturnRequestStatus.Rejected && RejectionReason == reason) return;
        if (Status is not (ReturnRequestStatus.Pending or ReturnRequestStatus.Approved) || RefundEntity != null)
            throw new BusinessException(ErrorRecord.ReturnStateConflict);
        Status = ReturnRequestStatus.Rejected;
        RejectionReason = reason;
        RejectedAt = now;
        RejectedBy = actor;
    }

    public bool Verify(Guid storeId, IReadOnlyDictionary<Guid, (int Received, int Damaged)> inspection,
        Guid actor, DateTime now)
    {
        if (Items.Count == 0 || Items.Count != inspection.Count || Items.Any(item =>
                !inspection.TryGetValue(item.OrderItemId, out var line) || line.Received != item.Quantity ||
                line.Received <= 0 || line.Damaged < 0 || line.Damaged > line.Received))
            throw new BusinessException(ErrorRecord.ReturnItemsInvalid);

        if (VerifiedAt.HasValue)
        {
            if (ReceivingStoreId == storeId && Items.All(i => i.DamagedQuantity == inspection[i.OrderItemId].Damaged))
                return false;
            throw new BusinessException(ErrorRecord.ReturnStateConflict);
        }
        if (Status != ReturnRequestStatus.Approved || Order?.OrderStatus != OrderStatus.Completed)
            throw new BusinessException(ErrorRecord.ReturnStateConflict);
        if (Order.PaymentStatus != PaymentStatus.Paid || RefundEntity != null)
            throw new BusinessException(ErrorRecord.RefundConflict);

        decimal amount = EligibleRefund(Order);
        if (amount > 0)
            RefundEntity = new RefundEntity { ReturnRequestId = Id, RefundAmount = amount, Status = RefundStatus.Pending, CreatedAt = now };
        foreach (var item in Items)
            item.DamagedQuantity = inspection[item.OrderItemId].Damaged;
        ReceivingStoreId = storeId;
        VerifiedBy = actor;
        VerifiedAt = now;
        Status = ReturnRequestStatus.Verified;
        return true;
    }

    private decimal EligibleRefund(OrderEntity order)
    {
        decimal gross = order.Items.Sum(line => line.TotalPrice);
        decimal paid = Math.Clamp(order.TotalAmount - order.ShippingFee, 0m, Math.Max(0m, gross));
        decimal returnedValue = 0;
        foreach (var item in Items)
        {
            var line = item.OrderItem;
            if (line == null || line.OrderId != order.Id || item.Quantity <= 0 || item.Quantity > line.Quantity || line.TotalPrice < 0)
                throw new BusinessException(ErrorRecord.ReturnItemsInvalid);
            returnedValue += line.TotalPrice * item.Quantity / line.Quantity;
        }
        if (gross <= 0 || returnedValue == gross) return paid;
        return Math.Min(paid, decimal.Round(paid * (returnedValue / gross), 2, MidpointRounding.AwayFromZero));
    }

    public void StartRefund(Guid actor, DateTime now)
    {
        var refund = RefundEntity;
        if (Status != ReturnRequestStatus.Verified || refund == null)
            throw new BusinessException(ErrorRecord.ReturnStateConflict);
        if (refund.Status == RefundStatus.Processing && refund.StartedBy == actor) return;
        if (refund.Status is not (RefundStatus.Pending or RefundStatus.Failed) ||
            Order!.PaymentStatus != PaymentStatus.Paid)
            throw new BusinessException(ErrorRecord.RefundConflict);
        refund.Status = RefundStatus.Processing;
        refund.StartedBy = actor;
        refund.StartedAt = now;
        refund.AttemptId = Guid.NewGuid();
        refund.FailureReason = null;
    }

    public void RecordRefund(Guid attemptId, decimal amount, string reference, Guid actor, bool isAdmin, DateTime now)
    {
        var refund = RefundEntity;
        if (refund == null || refund.AttemptId != attemptId || amount <= 0 || refund.RefundAmount != amount)
            throw new BusinessException(ErrorRecord.RefundConflict);
        if (refund.Status == RefundStatus.Refunded && refund.PaymentReference == reference) return;
        if (Status != ReturnRequestStatus.Verified || refund.Status != RefundStatus.Processing ||
            Order!.PaymentStatus != PaymentStatus.Paid)
            throw new BusinessException(ErrorRecord.RefundConflict);
        AuthorizeRefundOperator(actor, isAdmin, refund);
        refund.Status = RefundStatus.Refunded;
        refund.PaymentReference = reference;
        refund.RecordedBy = actor;
        refund.RefundedAt = now;
        Order.PaymentStatus = amount == Order.TotalAmount ? PaymentStatus.Refunded : PaymentStatus.PartiallyRefunded;
    }

    public void FailRefund(Guid attemptId, string reason, Guid actor, bool isAdmin)
    {
        var refund = RefundEntity;
        if (Status != ReturnRequestStatus.Verified || refund == null || refund.AttemptId != attemptId)
            throw new BusinessException(ErrorRecord.RefundConflict);
        AuthorizeRefundOperator(actor, isAdmin, refund);
        if (refund.Status == RefundStatus.Failed && refund.FailureReason == reason) return;
        if (refund.Status != RefundStatus.Processing)
            throw new BusinessException(ErrorRecord.RefundConflict);
        refund.Status = RefundStatus.Failed;
        refund.FailureReason = reason;
    }

    private static void AuthorizeRefundOperator(Guid actor, bool isAdmin, RefundEntity refund)
    {
        if (!isAdmin && refund.StartedBy != actor)
            throw new BusinessException(ErrorRecord.Forbidden);
    }

    public void Complete(Guid actor, DateTime now)
    {
        if (Status == ReturnRequestStatus.Completed) return;
        if (Status != ReturnRequestStatus.Verified || RefundEntity is { Status: not RefundStatus.Refunded })
            throw new BusinessException(ErrorRecord.ReturnStateConflict);
        Status = ReturnRequestStatus.Completed;
        CompletedAt = now;
        CompletedBy = actor;
    }
}
