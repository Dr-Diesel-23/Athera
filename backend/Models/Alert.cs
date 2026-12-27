namespace Aethera.Api.Models;

public sealed class Alert
{
    public long Id { get; set; }
    public string StationId { get; set; } = string.Empty;
    public string StationName { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty; // THRESHOLD_BREACH
    public string Severity { get; set; } = "MODERATE";
    public string Message { get; set; } = string.Empty;
    public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
}
