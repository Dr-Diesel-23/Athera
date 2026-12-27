namespace Aethera.Api.Models;

public sealed class TelemetryRecord
{
    public long Id { get; set; }
    public string StationId { get; set; } = string.Empty;
    public string StationName { get; set; } = string.Empty;
    public double Lat { get; set; }
    public double Lng { get; set; }

    public double? Pm25 { get; set; }
    public double? Pm10 { get; set; }
    public double? No2 { get; set; }
    public double? So2 { get; set; }
    public double? Co { get; set; }
    public double? O3 { get; set; }
    public double? UsAqi { get; set; }

    public double? Ph { get; set; }
    public double? Turbidity { get; set; }
    public double? DissolvedOxygen { get; set; }
    public double? Conductivity { get; set; }
    public double? WaterTempC { get; set; }

    public DateTime RecordedAtUtc { get; set; } = DateTime.UtcNow;
}
