namespace ConvenienceStore.Api.DTOs;

public class SalesReportResponse
{
    public int SalesCount { get; set; }
    public int CanceledSalesCount { get; set; }
    public decimal TotalSales { get; set; }
    public decimal AverageSale { get; set; }
    public List<SalesReportPaymentResponse> Payments { get; set; } = [];
    public List<SalesReportProductResponse> Products { get; set; } = [];
}

public class SalesReportPaymentResponse
{
    public int PaymentMethodId { get; set; }
    public string PaymentMethodName { get; set; } = string.Empty;
    public int SalesCount { get; set; }
    public decimal Total { get; set; }
}

public class SalesReportProductResponse
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public int Quantity { get; set; }
    public decimal Total { get; set; }
}
