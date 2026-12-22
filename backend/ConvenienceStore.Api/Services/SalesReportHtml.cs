using System.Globalization;
using System.Net;
using System.Text;
using ConvenienceStore.Api.DTOs;

namespace ConvenienceStore.Api.Services;

public static class SalesReportHtml
{
    private static readonly CultureInfo Culture = CultureInfo.GetCultureInfo("pt-BR");

    public static string Build(SalesReportResponse report, DateOnly from, DateOnly to)
    {
        var html = new StringBuilder();
        var period = $"{from.ToString("dd/MM/yyyy", Culture)} a {to.ToString("dd/MM/yyyy", Culture)}";
        var generatedAt = DateTime.Now.ToString("dd/MM/yyyy 'às' HH:mm", Culture);
        var canceledNote = report.CanceledSalesCount > 0
            ? "\n<p class=\"note\">Vendas canceladas não entram nos totais acima.</p>"
            : string.Empty;

        html.Append($$"""
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>Relatório de vendas - {{Encode(period)}}</title>
            <style>
            * { box-sizing: border-box; }
            body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; color: #111827; background: #eef1f4; }
            .no-print { max-width: 840px; margin: 16px auto 0; padding: 0 16px; display: flex; justify-content: flex-end; }
            .print-button { border: 0; border-radius: 8px; background: #16a34a; color: #fff; font-size: 16px; font-weight: 700; padding: 10px 18px; cursor: pointer; }
            .print-button:hover { background: #15803d; }
            .page { max-width: 840px; margin: 16px auto 32px; background: #fff; padding: 32px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08); }
            header { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; flex-wrap: wrap; border-bottom: 2px solid #16a34a; padding-bottom: 14px; margin-bottom: 24px; }
            header h1 { margin: 0 0 4px; font-size: 24px; }
            header p { margin: 0; color: #4b5563; font-size: 14px; }
            .generated { text-align: right; color: #4b5563; font-size: 13px; }
            .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 24px; }
            .summary-card { border: 1px solid #d1d5db; border-radius: 8px; padding: 12px 14px; }
            .summary-card span { display: block; font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #4b5563; margin-bottom: 4px; }
            .summary-card strong { font-size: 20px; }
            .summary-card.total { background: #f0fdf4; border-color: #16a34a; color: #15803d; }
            .note { color: #4b5563; font-size: 13px; margin: -12px 0 0; }
            h2 { font-size: 17px; margin: 24px 0 10px; }
            table { width: 100%; border-collapse: collapse; font-size: 14px; }
            th, td { padding: 9px 12px; border: 1px solid #d1d5db; text-align: left; }
            th { background: #f3f4f6; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: #374151; }
            .right { text-align: right; }
            tfoot td { font-weight: 700; background: #f9fafb; }
            .empty { color: #4b5563; padding: 16px; border: 1px dashed #d1d5db; border-radius: 8px; text-align: center; }
            @media (max-width: 640px) {
                .page { margin: 0; padding: 18px; border-radius: 0; }
                .summary { grid-template-columns: repeat(2, 1fr); }
            }
            @media print {
                @page { size: A4; margin: 14mm; }
                body { background: #fff; }
                .no-print { display: none !important; }
                .page { max-width: none; margin: 0; padding: 0; border-radius: 0; box-shadow: none; }
                h2 { margin-top: 20px; }
                thead { display: table-header-group; }
                tr { page-break-inside: avoid; }
            }
            </style>
            </head>
            <body>
            <div class="no-print">
                <button class="print-button" type="button" onclick="window.print()">🖨️ Imprimir</button>
            </div>
            <main class="page">
                <header>
                    <div>
                        <h1>Relatório de vendas</h1>
                        <p>MP Conveniência · Período: {{Encode(period)}}</p>
                    </div>
                    <div class="generated">Gerado em {{Encode(generatedAt)}}</div>
                </header>

                <section class="summary">
                    <div class="summary-card total">
                        <span>Total de vendas</span>
                        <strong>{{FormatCurrency(report.TotalSales)}}</strong>
                    </div>
                    <div class="summary-card">
                        <span>Vendas realizadas</span>
                        <strong>{{report.SalesCount}}</strong>
                    </div>
                    <div class="summary-card">
                        <span>Média por venda</span>
                        <strong>{{FormatCurrency(report.AverageSale)}}</strong>
                    </div>
                    <div class="summary-card">
                        <span>Vendas canceladas</span>
                        <strong>{{report.CanceledSalesCount}}</strong>
                    </div>
                </section>
            {{canceledNote}}
            """);

        html.Append("\n<h2>Por forma de pagamento</h2>");
        AppendPayments(html, report.Payments);

        html.Append("\n<h2>Produtos vendidos</h2>");
        AppendProducts(html, report.Products);

        html.Append("""

                </main>
            </body>
            </html>
            """);

        return html.ToString();
    }

    private static void AppendPayments(StringBuilder html, List<SalesReportPaymentResponse> payments)
    {
        if (payments.Count == 0)
        {
            html.Append("\n<p class=\"empty\">Nenhuma venda neste período.</p>");
            return;
        }

        html.Append("""

            <table>
                <thead>
                    <tr>
                        <th>Forma de pagamento</th>
                        <th class="right">Vendas</th>
                        <th class="right">Total</th>
                    </tr>
                </thead>
                <tbody>
            """);

        foreach (var payment in payments)
        {
            html.Append($"""
                <tr>
                    <td>{Encode(payment.PaymentMethodName)}</td>
                    <td class="right">{payment.SalesCount}</td>
                    <td class="right">{FormatCurrency(payment.Total)}</td>
                </tr>
            """);
        }

        html.Append("\n    </tbody>\n    <tfoot>\n        <tr>");
        html.Append($"<td>Total</td><td class=\"right\">{payments.Sum(p => p.SalesCount)}</td><td class=\"right\">{FormatCurrency(payments.Sum(p => p.Total))}</td>");
        html.Append("</tr>\n    </tfoot>\n</table>");
    }

    private static void AppendProducts(StringBuilder html, List<SalesReportProductResponse> products)
    {
        if (products.Count == 0)
        {
            html.Append("\n<p class=\"empty\">Nenhum produto vendido neste período.</p>");
            return;
        }

        html.Append("""

            <table>
                <thead>
                    <tr>
                        <th>Produto</th>
                        <th class="right">Quantidade</th>
                        <th class="right">Total</th>
                    </tr>
                </thead>
                <tbody>
            """);

        foreach (var product in products)
        {
            html.Append($"""
                <tr>
                    <td>{Encode(product.ProductName)}</td>
                    <td class="right">{product.Quantity}</td>
                    <td class="right">{FormatCurrency(product.Total)}</td>
                </tr>
            """);
        }

        html.Append("\n    </tbody>\n    <tfoot>\n        <tr>");
        html.Append($"<td>Total</td><td class=\"right\">{products.Sum(p => p.Quantity)}</td><td class=\"right\">{FormatCurrency(products.Sum(p => p.Total))}</td>");
        html.Append("</tr>\n    </tfoot>\n</table>");
    }

    private static string FormatCurrency(decimal value) => value.ToString("C", Culture);

    private static string Encode(string value) => WebUtility.HtmlEncode(value);
}
