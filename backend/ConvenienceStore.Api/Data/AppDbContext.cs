using ConvenienceStore.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace ConvenienceStore.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Product> Products => Set<Product>();
    public DbSet<StockMovement> StockMovements => Set<StockMovement>();
    public DbSet<Sale> Sales => Set<Sale>();
    public DbSet<SaleItem> SaleItems => Set<SaleItem>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<PaymentMethod> PaymentMethods => Set<PaymentMethod>();
    public DbSet<CashClosing> CashClosings => Set<CashClosing>();
    public DbSet<CashClosingPayment> CashClosingPayments => Set<CashClosingPayment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Product>(entity =>
        {
            entity.Property(p => p.Name).IsRequired();
            entity.Property(p => p.Price).HasColumnType("decimal(18,2)");
            entity.HasIndex(p => p.Name);
            entity.HasIndex(p => p.Barcode).IsUnique();
        });

        modelBuilder.Entity<StockMovement>(entity =>
        {
            entity.HasOne(m => m.Product)
                .WithMany(p => p.StockMovements)
                .HasForeignKey(m => m.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
            entity.HasIndex(m => m.ProductId);
        });

        modelBuilder.Entity<Sale>(entity =>
        {
            entity.Property(s => s.TotalAmount).HasColumnType("decimal(18,2)");
            entity.Property(s => s.AmountPaid).HasColumnType("decimal(18,2)");
            entity.Property(s => s.ChangeAmount).HasColumnType("decimal(18,2)");
            entity.HasOne(s => s.PaymentMethod)
                .WithMany()
                .HasForeignKey(s => s.PaymentMethodId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SaleItem>(entity =>
        {
            entity.Property(i => i.UnitPrice).HasColumnType("decimal(18,2)");
            entity.Property(i => i.Subtotal).HasColumnType("decimal(18,2)");
            entity.HasOne(i => i.Sale)
                .WithMany(s => s.Items)
                .HasForeignKey(i => i.SaleId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(i => i.ProductId);
        });

        modelBuilder.Entity<Customer>(entity =>
        {
            entity.Property(c => c.Name).IsRequired();
            entity.HasIndex(c => c.Cpf).IsUnique();
        });

        modelBuilder.Entity<PaymentMethod>(entity =>
        {
            entity.Property(pm => pm.Name).IsRequired();
            entity.HasData(
                new PaymentMethod { Id = 1, Name = "Dinheiro", IsActive = true, DisplayOrder = 1 },
                new PaymentMethod { Id = 2, Name = "Cartão", IsActive = true, DisplayOrder = 2 },
                new PaymentMethod { Id = 3, Name = "Pix", IsActive = true, DisplayOrder = 3 },
                new PaymentMethod { Id = 4, Name = "Solana Pay", IsActive = true, DisplayOrder = 4 });
        });

        modelBuilder.Entity<CashClosing>(entity =>
        {
            entity.Property(c => c.TotalSales).HasColumnType("decimal(18,2)");
            entity.Property(c => c.CashSales).HasColumnType("decimal(18,2)");
            entity.Property(c => c.CashFund).HasColumnType("decimal(18,2)");
            entity.Property(c => c.CashCounted).HasColumnType("decimal(18,2)");
            entity.Property(c => c.CashDifference).HasColumnType("decimal(18,2)");
            entity.HasMany(c => c.Payments)
                .WithOne(p => p.CashClosing)
                .HasForeignKey(p => p.CashClosingId)
                .OnDelete(DeleteBehavior.Cascade);
            entity.HasIndex(c => c.PeriodEnd);
        });

        modelBuilder.Entity<CashClosingPayment>(entity =>
        {
            entity.Property(p => p.PaymentMethodName).IsRequired();
            entity.Property(p => p.Total).HasColumnType("decimal(18,2)");
        });
    }
}
