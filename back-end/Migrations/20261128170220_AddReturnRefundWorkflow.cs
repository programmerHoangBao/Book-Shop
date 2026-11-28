using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace back_end.Migrations
{
    /// <inheritdoc />
    public partial class AddReturnRefundWorkflow : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<Guid>(
                name: "CompletedBy",
                table: "ReturnRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "ReceivingStoreId",
                table: "ReturnRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "RejectedBy",
                table: "ReturnRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "RejectionReason",
                table: "ReturnRequests",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "VerifiedAt",
                table: "ReturnRequests",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "VerifiedBy",
                table: "ReturnRequests",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "DamagedQuantity",
                table: "ReturnItems",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "AttemptId",
                table: "Refunds",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "FailureReason",
                table: "Refunds",
                type: "character varying(1000)",
                maxLength: 1000,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "PaymentReference",
                table: "Refunds",
                type: "character varying(128)",
                maxLength: 128,
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "RecordedBy",
                table: "Refunds",
                type: "uuid",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "StartedAt",
                table: "Refunds",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<Guid>(
                name: "StartedBy",
                table: "Refunds",
                type: "uuid",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Refunds_PaymentReference",
                table: "Refunds",
                column: "PaymentReference",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Refunds_PaymentReference",
                table: "Refunds");

            migrationBuilder.DropColumn(
                name: "CompletedBy",
                table: "ReturnRequests");

            migrationBuilder.DropColumn(
                name: "ReceivingStoreId",
                table: "ReturnRequests");

            migrationBuilder.DropColumn(
                name: "RejectedBy",
                table: "ReturnRequests");

            migrationBuilder.DropColumn(
                name: "RejectionReason",
                table: "ReturnRequests");

            migrationBuilder.DropColumn(
                name: "VerifiedAt",
                table: "ReturnRequests");

            migrationBuilder.DropColumn(
                name: "VerifiedBy",
                table: "ReturnRequests");

            migrationBuilder.DropColumn(
                name: "DamagedQuantity",
                table: "ReturnItems");

            migrationBuilder.DropColumn(
                name: "AttemptId",
                table: "Refunds");

            migrationBuilder.DropColumn(
                name: "FailureReason",
                table: "Refunds");

            migrationBuilder.DropColumn(
                name: "PaymentReference",
                table: "Refunds");

            migrationBuilder.DropColumn(
                name: "RecordedBy",
                table: "Refunds");

            migrationBuilder.DropColumn(
                name: "StartedAt",
                table: "Refunds");

            migrationBuilder.DropColumn(
                name: "StartedBy",
                table: "Refunds");
        }
    }
}
