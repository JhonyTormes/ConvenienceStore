using ConvenienceStore.Api.Data;
using ConvenienceStore.Api.DTOs;
using ConvenienceStore.Api.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace ConvenienceStore.Api.Controllers;

[ApiController]
[Route("api/cash-closings")]
public class CashClosingsController(AppDbContext db) : ControllerBase
{
    private const int CashPaymentMethodId = 1;

    [HttpGet("preview")]
    public async Task<ActionResult<CashClosingPreviewResponse>> Preview(CancellationToken ct)
    {
        var lastClosing = await GetLastClosingAsync(ct);
        var periodEnd = DateTime.UtcNow;
        var periodStart = lastClosing?.PeriodEnd ?? await GetFirstSaleAtAsync(ct) ?? periodEnd;

        var summary = await BuildSummaryAsync(periodStart, periodEnd, ct);

        return Ok(new CashClosingPreviewResponse
        {
            PeriodStart = AsUtc(periodStart),
            PeriodEnd = AsUtc(periodEnd),
            HasPreviousClosing = lastClosing is not null,
            SalesCount = summary.SalesCount,
            CanceledSalesCount = summary.CanceledSalesCount,
            TotalSales = summary.TotalSales,
            CashSales = summary.CashSales,
            SuggestedCashFund = lastClosing?.CashFund ?? 0,
            Payments = summary.Payments
        });
    }

    [HttpPost]
    public async Task<ActionResult<CashClosingResponse>> Create(
        CreateCashClosingRequest request,
        CancellationToken ct)
    {
        var lastClosing = await GetLastClosingAsync(ct);
        var periodEnd = DateTime.UtcNow;
        var periodStart = lastClosing?.PeriodEnd ?? await GetFirstSaleAtAsync(ct) ?? periodEnd;

        var summary = await BuildSummaryAsync(periodStart, periodEnd, ct);

        var closing = new CashClosing
        {
            PeriodStart = periodStart,
            PeriodEnd = periodEnd,
            SalesCount = summary.SalesCount,
            CanceledSalesCount = summary.CanceledSalesCount,
            TotalSales = summary.TotalSales,
            CashSales = summary.CashSales,
            CashFund = request.CashFund,
            CashCounted = request.CashCounted,
            CashDifference = request.CashCounted.HasValue
                ? request.CashCounted.Value - (summary.CashSales + request.CashFund)
                : null,
            Payments = summary.Payments.Select(p => new CashClosingPayment
            {
                PaymentMethodId = p.PaymentMethodId,
                PaymentMethodName = p.PaymentMethodName,
                SalesCount = p.SalesCount,
                Total = p.Total
            }).ToList()
        };

        db.CashClosings.Add(closing);
        await db.SaveChangesAsync(ct);

        return Ok(closing.ToResponse());
    }

    [HttpGet]
    public async Task<ActionResult<List<CashClosingResponse>>> GetAll(
        [FromQuery] int limit = 20,
        CancellationToken ct = default)
    {
        var closings = await db.CashClosings
            .AsNoTracking()
            .Include(c => c.Payments)
            .OrderByDescending(c => c.PeriodEnd)
            .ThenByDescending(c => c.Id)
            .Take(Math.Clamp(limit, 1, 100))
            .ToListAsync(ct);

        return Ok(closings.Select(c => c.ToResponse()).ToList());
    }

    private Task<CashClosing?> GetLastClosingAsync(CancellationToken ct) =>
        db.CashClosings
            .AsNoTracking()
            .OrderByDescending(c => c.PeriodEnd)
            .ThenByDescending(c => c.Id)
            .FirstOrDefaultAsync(ct);

    private Task<DateTime?> GetFirstSaleAtAsync(CancellationToken ct) =>
        db.Sales.MinAsync(s => (DateTime?)s.CreatedAt, ct);

    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private async Task<Summary> BuildSummaryAsync(DateTime start, DateTime end, CancellationToken ct)
    {
        var sales = await db.Sales
            .AsNoTracking()
            .Where(s => s.CreatedAt >= start && s.CreatedAt < end)
            .Select(s => new
            {
                s.PaymentMethodId,
                PaymentMethodName = s.PaymentMethod.Name,
                s.PaymentMethod.DisplayOrder,
                s.TotalAmount,
                s.IsCanceled
            })
            .ToListAsync(ct);

        var activeSales = sales.Where(s => !s.IsCanceled).ToList();

        var payments = activeSales
            .GroupBy(s => new { s.PaymentMethodId, s.PaymentMethodName, s.DisplayOrder })
            .OrderBy(g => g.Key.DisplayOrder)
            .ThenBy(g => g.Key.PaymentMethodId)
            .Select(g => new CashClosingPaymentResponse
            {
                PaymentMethodId = g.Key.PaymentMethodId,
                PaymentMethodName = g.Key.PaymentMethodName,
                SalesCount = g.Count(),
                Total = g.Sum(s => s.TotalAmount)
            })
            .ToList();

        return new Summary(
            SalesCount: activeSales.Count,
            CanceledSalesCount: sales.Count(s => s.IsCanceled),
            TotalSales: activeSales.Sum(s => s.TotalAmount),
            CashSales: activeSales
                .Where(s => s.PaymentMethodId == CashPaymentMethodId)
                .Sum(s => s.TotalAmount),
            Payments: payments);
    }

    private sealed record Summary(
        int SalesCount,
        int CanceledSalesCount,
        decimal TotalSales,
        decimal CashSales,
        List<CashClosingPaymentResponse> Payments);
}
