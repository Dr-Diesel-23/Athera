using System.Text;
using Aethera.Api.Models;
using Aethera.Api.Services;

namespace Aethera.Api.Endpoints;

public static class MonitoringEndpoints
{
    public static RouteGroupBuilder MapMonitoringEndpoints(this IEndpointRouteBuilder app)
    {
        var group = app.MapGroup("/api").WithTags("Monitoring");

        group.MapGet("/metrics/overview", async (AirQualityService aq, CancellationToken ct) =>
        {
            var live = await aq.GetAllLiveStationsAsync(ct);
            var validAqis = live.Where(x => x.LiveAir is not null).Select(x => x.LiveAir!.UsAqi).ToArray();
            var avgAqi = validAqis.Length > 0 ? Math.Round(validAqis.Average(), 1) : 0;

            return Results.Ok(new
            {
                activeNodes = live.Count,
                onlineNodes = live.Count(s => s.Station.Status == "ONLINE"),
                averageAqi = avgAqi,
                source = "Open-Meteo Air Quality API (Real-time)",
                updatedAtUtc = DateTime.UtcNow
            });
        });

        group.MapGet("/metrics/deep-dive", async (string? zone, AirQualityService aq, CancellationToken ct) =>
        {
            var live = await aq.GetAllLiveStationsAsync(ct);
            var filtered = string.IsNullOrWhiteSpace(zone)
                ? live
                : live.Where(s => s.Station.Zone.Equals(zone, StringComparison.OrdinalIgnoreCase)).ToArray();

            return Results.Ok(new { zone = zone ?? "ALL", stations = filtered, updatedAtUtc = DateTime.UtcNow });
        });

        group.MapGet("/spatial/stations", async (AirQualityService aq, WaterQualityService wq, CancellationToken ct) =>
        {
            var liveAir = await aq.GetAllLiveStationsAsync(ct);
            var results = await Task.WhenAll(liveAir.Select(async item =>
            {
                LiveWaterReading? water = item.Station.Type is "WATER" or "HYBRID"
                    ? await wq.GetLiveWaterConditionsAsync(item.Station.Coordinates.Lat, item.Station.Coordinates.Lng, ct)
                    : null;
                return new { item.Station, item.LiveAir, LiveWater = water };
            }));
            return Results.Ok(results);
        });

        group.MapGet("/spatial/live", async (double lat, double lng, AirQualityService aq, WaterQualityService wq, CancellationToken ct) =>
        {
            var airTask = aq.GetLiveAirQualityAsync(lat, lng, ct);
            var waterTask = wq.GetLiveWaterConditionsAsync(lat, lng, ct);
            await Task.WhenAll(airTask, waterTask);

            return Results.Ok(new
            {
                lat,
                lng,
                liveAir = airTask.Result,
                liveWater = waterTask.Result,
                observedAtUtc = DateTime.UtcNow
            });
        });

        group.MapGet("/spatial/history", async (double lat, double lng, int days, AirQualityService aq, CancellationToken ct) =>
        {
            var history = await aq.GetHistoryAsync(lat, lng, days <= 0 ? 14 : days, ct);
            return Results.Ok(new { lat, lng, days = Math.Clamp(days <= 0 ? 14 : days, 1, 14), history });
        });

        group.MapGet("/telemetry/recorded", (string? stationId, int? limit, Aethera.Api.Data.AetheraDbContext db) =>
        {
            var query = db.TelemetryRecords.AsQueryable();
            if (!string.IsNullOrWhiteSpace(stationId))
                query = query.Where(r => r.StationId == stationId);

            var rows = query
                .OrderByDescending(r => r.RecordedAtUtc)
                .Take(Math.Clamp(limit ?? 50, 1, 500))
                .ToList();

            return Results.Ok(rows);
        });

        group.MapGet("/alerts", (int? limit, Aethera.Api.Data.AetheraDbContext db) =>
        {
            var alerts = db.Alerts
                .OrderByDescending(a => a.CreatedAtUtc)
                .Take(Math.Clamp(limit ?? 20, 1, 100))
                .ToList();

            return Results.Ok(alerts);
        });

        group.MapPost("/simulator/run", (SimulationRequest req) =>
        {
            var aqi = Math.Round((req.Air.Pm25 * 1.4 + req.Air.Pm10 * 0.6 + req.Air.No2 * 0.5) / 2.0, 1);
            var aqiSeverity = aqi switch
            {
                <= 50 => "GOOD",
                <= 100 => "SATISFACTORY",
                <= 200 => "MODERATE",
                <= 300 => "POOR",
                _ => "SEVERE"
            };

            var wqi = Math.Round(Math.Clamp(100 - (req.Water.Turbidity * 4.5 + Math.Abs(req.Water.Ph - 7.0) * 12), 0, 100), 1);
            var wqiSeverity = wqi switch
            {
                >= 80 => "GOOD",
                >= 60 => "SATISFACTORY",
                >= 40 => "MODERATE",
                >= 20 => "POOR",
                _ => "SEVERE"
            };

            return Results.Ok(new SimulationResponse(aqi, aqiSeverity, wqi, wqiSeverity, DateTime.UtcNow));
        });

        group.MapGet("/benchmarks", () => Results.Ok(new[]
        {
            new { region = "Bengaluru", avgAqi = 84, avgWqi = 68, compliancePct = 78.4 },
            new { region = "Tokyo", avgAqi = 32, avgWqi = 91, compliancePct = 97.2 },
            new { region = "Singapore", avgAqi = 38, avgWqi = 88, compliancePct = 95.6 }
        }));

        group.MapGet("/export/csv", () =>
        {
            var sb = new StringBuilder();
            sb.AppendLine("Id,Name,Type,Zone,Status,BatteryPercent,Protocol");
            foreach (var s in AirQualityService.BaseStations)
            {
                sb.AppendLine($"{s.Id},{s.Name},{s.Type},{s.Zone},{s.Status},{s.BatteryPercent},{s.Protocol}");
            }
            return Results.File(Encoding.UTF8.GetBytes(sb.ToString()), "text/csv", "aethera-stations.csv");
        });

        return group;
    }
}
