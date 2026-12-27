using Aethera.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Aethera.Api.Data;

public sealed class AetheraDbContext(DbContextOptions<AetheraDbContext> options) : DbContext(options)
{
    public DbSet<Inquiry> Inquiries => Set<Inquiry>();
    public DbSet<TelemetryRecord> TelemetryRecords => Set<TelemetryRecord>();
    public DbSet<Alert> Alerts => Set<Alert>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Inquiry>(entity =>
        {
            entity.HasKey(e => e.Reference);
            entity.Property(e => e.Name).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Email).HasMaxLength(254).IsRequired();
            entity.Property(e => e.Message).HasMaxLength(3000).IsRequired();
        });

        modelBuilder.Entity<TelemetryRecord>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.StationId).HasMaxLength(32).IsRequired();
            entity.Property(e => e.StationName).HasMaxLength(120).IsRequired();
            entity.HasIndex(e => new { e.StationId, e.RecordedAtUtc });
        });
    }
}
