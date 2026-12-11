namespace ConvenienceStore.Api.Models;

public class CashClosing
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

    public List<CashClosingPayment> Payments { get; set; } = [];
}

public class CashClosingPayment
{
    public int Id { get; set; }

    public int CashClosingId { get; set; }

    public CashClosing CashClosing { get; set; } = null!;

    public int PaymentMethodId { get; set; }

    public string PaymentMethodName { get; set; } = string.Empty;

    public int SalesCount { get; set; }

    public decimal Total { get; set; }
}
