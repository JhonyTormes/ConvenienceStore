using ConvenienceStore.Api.Data;
using ConvenienceStore.Api.DTOs;
using ConvenienceStore.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ConvenienceStore.Api.Controllers;

[ApiController]
[Route("api/reports")]
public class ReportsController(AppDbContext db) : ControllerBase
{
    [HttpGet("sales/print")]
    public async Task<IActionResult> SalesPrint(
        [FromQuery] DateOnly? from,
        [FromQuery] DateOnly? to,
        CancellationToken ct)
    {
        if (from is null || to is null)
            return BadRequest(new { message = "Informe o período do relatório." });

        if (to.Value < from.Value)
            return BadRequest(new { message = "A data final não pode ser antes da data inicial." });

        var start = LocalDayStartToUtc(from.Value);
        var end = LocalDayStartToUtc(to.Value.AddDays(1));

        var sales = await db.Sales
            .AsNoTracking()
            .Where(s => s.CreatedAt >= start && s.CreatedAt < end)
            .Select(s => new
            {
                s.PaymentMethodId,
                PaymentMethodName = s.PaymentMethod.Name,
                DisplayOrder = s.PaymentMethod.DisplayOrder,
                s.TotalAmount,
                s.IsCanceled,
                Items = s.Items.Select(i => new
                {
                    i.ProductId,
                    i.ProductName,
                    i.Quantity,
                    i.Subtotal
                }).ToList()
            })
            .ToListAsync(ct);

        var activeSales = sales.Where(s => !s.IsCanceled).ToList();
        var totalSales = activeSales.Sum(s => s.TotalAmount);

        var report = new SalesReportResponse
        {
            SalesCount = activeSales.Count,
            CanceledSalesCount = sales.Count(s => s.IsCanceled),
            TotalSales = totalSales,
            AverageSale = activeSales.Count > 0 ? totalSales / activeSales.Count : 0,
            Payments = activeSales
                .GroupBy(s => new { s.PaymentMethodId, s.PaymentMethodName, s.DisplayOrder })
                .OrderBy(g => g.Key.DisplayOrder)
                .ThenBy(g => g.Key.PaymentMethodId)
                .Select(g => new SalesReportPaymentResponse
                {
                    PaymentMethodId = g.Key.PaymentMethodId,
                    PaymentMethodName = g.Key.PaymentMethodName,
                    SalesCount = g.Count(),
                    Total = g.Sum(s => s.TotalAmount)
                })
                .ToList(),
            Products = activeSales
                .SelectMany(s => s.Items)
                .GroupBy(i => i.ProductId)
                .Select(g => new SalesReportProductResponse
                {
                    ProductId = g.Key,
                    ProductName = g.First().ProductName,
                    Quantity = g.Sum(i => i.Quantity),
                    Total = g.Sum(i => i.Subtotal)
                })
                .OrderByDescending(p => p.Total)
                .ThenBy(p => p.ProductName)
                .ToList()
        };

        return Content(
            SalesReportHtml.Build(report, from.Value, to.Value),
            "text/html; charset=utf-8");
    }

    private static DateTime LocalDayStartToUtc(DateOnly date) =>
        DateTime.SpecifyKind(date.ToDateTime(TimeOnly.MinValue), DateTimeKind.Local).ToUniversalTime();
}
