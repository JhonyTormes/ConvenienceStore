using System.ComponentModel.DataAnnotations;
using ConvenienceStore.Api.Models;

namespace ConvenienceStore.Api.DTOs;

public class CreateCashClosingRequest
{
    [Range(0, double.MaxValue)]
    public decimal CashFund { get; set; }

    [Range(0, double.MaxValue)]
    public decimal? CashCounted { get; set; }
}

public class CashClosingPreviewResponse
{
    public DateTime PeriodStart { get; set; }
    public DateTime PeriodEnd { get; set; }
    public bool HasPreviousClosing { get; set; }
    public int SalesCount { get; set; }
    public int CanceledSalesCount { get; set; }
    public decimal TotalSales { get; set; }
    public decimal CashSales { get; set; }
    public decimal SuggestedCashFund { get; set; }
    public List<CashClosingPaymentResponse> Payments { get; set; } = [];
}

public class CashClosingResponse
{
    public int Id { get; set; }
    public DateTime PeriodStart { get; set; }
    public DateTime PeriodEnd { get; set; }
    public int SalesCount { get; set; }
    public int CanceledSalesCount { get; set; }
    public decimal TotalSales { get; set; }
    public decimal CashSales { get; set; }
    public decimal CashFund { get; set; }
    public decimal? CashCounted { get; set; }
    public decimal? CashDifference { get; set; }
    public List<CashClosingPaymentResponse> Payments { get; set; } = [];
}

public class CashClosingPaymentResponse
{
    public int PaymentMethodId { get; set; }
    public string PaymentMethodName { get; set; } = string.Empty;
    public int SalesCount { get; set; }
    public decimal Total { get; set; }
}

public static class CashClosingMapper
{
    private static DateTime AsUtc(DateTime value) =>
        value.Kind == DateTimeKind.Utc ? value : DateTime.SpecifyKind(value, DateTimeKind.Utc);

    public static CashClosingResponse ToResponse(this CashClosing closing) => new()
    {
        Id = closing.Id,
        PeriodStart = AsUtc(closing.PeriodStart),
        PeriodEnd = AsUtc(closing.PeriodEnd),
        SalesCount = closing.SalesCount,
        CanceledSalesCount = closing.CanceledSalesCount,
        TotalSales = closing.TotalSales,
        CashSales = closing.CashSales,
        CashFund = closing.CashFund,
        CashCounted = closing.CashCounted,
        CashDifference = closing.CashDifference,
        Payments = closing.Payments
            .OrderBy(p => p.Id)
            .Select(p => new CashClosingPaymentResponse
            {
                PaymentMethodId = p.PaymentMethodId,
                PaymentMethodName = p.PaymentMethodName,
                SalesCount = p.SalesCount,
                Total = p.Total
            })
            .ToList()
    };
}
