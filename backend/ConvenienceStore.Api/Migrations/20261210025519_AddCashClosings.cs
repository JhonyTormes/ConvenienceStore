using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ConvenienceStore.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddCashClosings : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CashClosings",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    PeriodStart = table.Column<DateTime>(type: "TEXT", nullable: false),
                    PeriodEnd = table.Column<DateTime>(type: "TEXT", nullable: false),
                    SalesCount = table.Column<int>(type: "INTEGER", nullable: false),
                    CanceledSalesCount = table.Column<int>(type: "INTEGER", nullable: false),
                    TotalSales = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    CashSales = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    CashFund = table.Column<decimal>(type: "decimal(18,2)", nullable: false),
                    CashCounted = table.Column<decimal>(type: "decimal(18,2)", nullable: true),
                    CashDifference = table.Column<decimal>(type: "decimal(18,2)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CashClosings", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "CashClosingPayments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    CashClosingId = table.Column<int>(type: "INTEGER", nullable: false),
                    PaymentMethodId = table.Column<int>(type: "INTEGER", nullable: false),
                    PaymentMethodName = table.Column<string>(type: "TEXT", nullable: false),
                    SalesCount = table.Column<int>(type: "INTEGER", nullable: false),
                    Total = table.Column<decimal>(type: "decimal(18,2)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CashClosingPayments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CashClosingPayments_CashClosings_CashClosingId",
                        column: x => x.CashClosingId,
                        principalTable: "CashClosings",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CashClosingPayments_CashClosingId",
                table: "CashClosingPayments",
                column: "CashClosingId");

            migrationBuilder.CreateIndex(
                name: "IX_CashClosings_PeriodEnd",
                table: "CashClosings",
                column: "PeriodEnd");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CashClosingPayments");

            migrationBuilder.DropTable(
                name: "CashClosings");
        }
    }
}
