using back_end.Entities.Interfaces;
using System.ComponentModel.DataAnnotations;
using back_end.Enums;
using back_end.Exceptions;
using back_end.Records;
using System.ComponentModel.DataAnnotations.Schema;

namespace back_end.Entities
{
    public class InventoryEntity : IAuditable
    {
        [Key]
        public Guid Id { get; set; } = Guid.CreateVersion7();

        [Required]
        public Guid StoreId { get; set; }

        [Required]
        public Guid BookId { get; set; }
        [Required]
        public int Quantity { get; set; } = 0;
        [Required]
        public int ReservedQuantity { get; set; } = 0;
        [Required]
        public int AvailableQuantity { get; set; } = 0;
        [Required]
        public int DamagedQuantity { get; set; } = 0;
        [Required]
        public int IncomingQuantity { get; set; } = 0;
        public DateTime CreatedAt { get; set; }
        public DateTime? UpdatedAt { get; set; }
        public bool IsDeleted { get; set; }

        public StoreEntity? Store { get; set; }
        public BookEntity? Book { get; set; }
        public ICollection<InventoryTransactionEntity> transactions { get; set; } = new List<InventoryTransactionEntity>();

        public InventoryTransactionEntity RecordMovement(
            TransactionType type, int quantity, Guid userId, string reason)
        {
            if (quantity < 0 || (quantity == 0 && type != TransactionType.Stocktake))
                throw new BusinessException(ErrorRecord.RequestInvalid);

            long onHand = Quantity;
            int reserved = ReservedQuantity;
            long available = AvailableQuantity;
            long damaged = DamagedQuantity;
            long incoming = IncomingQuantity;
            int unitsMoved = quantity;
            switch (type)
            {
                case TransactionType.FulfillReservation:
                    if (quantity > reserved)
                        throw new BusinessException(ErrorRecord.InventoryConflict);
                    reserved -= quantity;
                    onHand -= quantity;
                    break;
                case TransactionType.Export:
                case TransactionType.TransferOut:
                    onHand -= quantity;
                    available -= quantity;
                    break;
                case TransactionType.Damage:
                    available -= quantity;
                    damaged += quantity;
                    break;
                case TransactionType.Return:
                    onHand += quantity;
                    available += quantity;
                    break;
                case TransactionType.Stocktake:
                    onHand = quantity;
                    available = onHand - ReservedQuantity - damaged;
                    unitsMoved = Math.Abs(quantity - Quantity);
                    break;
                case TransactionType.TransferPending:
                    incoming += quantity;
                    break;
                case TransactionType.TransferReceived:
                    incoming -= quantity;
                    onHand += quantity;
                    available += quantity;
                    break;
                default:
                    throw new BusinessException(ErrorRecord.RequestInvalid);
            }

            if (available < 0 || onHand < (long)reserved + damaged)
                throw new BusinessException(ErrorRecord.InsufficientStock);
            if (incoming < 0 || onHand > int.MaxValue || available > int.MaxValue ||
                damaged > int.MaxValue || incoming > int.MaxValue)
                throw new BusinessException(ErrorRecord.InventoryConflict);

            var movement = new InventoryTransactionEntity
            {
                Inventory = this,
                InventoryId = Id,
                UserId = userId,
                TransactionType = type,
                Quantity = unitsMoved,
                QuntityBefore = Quantity,
                QuantityAfter = (int)onHand,
                Reason = reason
            };
            Quantity = (int)onHand;
            ReservedQuantity = reserved;
            AvailableQuantity = (int)available;
            DamagedQuantity = (int)damaged;
            IncomingQuantity = (int)incoming;
            return movement;
        }
    }
}
