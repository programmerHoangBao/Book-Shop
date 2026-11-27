using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace back_end.Migrations
{
    /// <inheritdoc />
    public partial class TrackInventoryTransfers : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CounterpartyStoreId",
                table: "InventoryTransactions",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "TransferId",
                table: "InventoryTransactions",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_InventoryTransactions_TransferId_TransactionType",
                table: "InventoryTransactions",
                columns: new[] { "TransferId", "TransactionType" },
                unique: true,
                filter: "\"TransferId\" IS NOT NULL");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_InventoryTransactions_TransferId_TransactionType",
                table: "InventoryTransactions");

            migrationBuilder.DropColumn(
                name: "CounterpartyStoreId",
                table: "InventoryTransactions");

            migrationBuilder.DropColumn(
                name: "TransferId",
                table: "InventoryTransactions");
        }
    }
}
