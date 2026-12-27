using Aethera.Api.Data;
using Aethera.Api.Hubs;
using Aethera.Api.Models;
using Microsoft.AspNetCore.SignalR;

namespace Aethera.Api.Services;

public sealed class TelemetryBroadcastService(
    AirQualityService airQualityService,
    WaterQualityService waterQualityService,
    IServiceScopeFactory scopeFactory,
    IHubContext<TelemetryHub> hubContext,
    ILogger<TelemetryBroadcastService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        using var timer = new PeriodicTimer(TimeSpan.FromSeconds(60));
        while (!stoppingToken.IsCancellationRequested && await timer.WaitForNextTickAsync(stoppingToken))
        {
            try
            {
                var snapshot = await airQualityService.GetAllLiveStationsAsync(stoppingToken);

                using var scope = scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AetheraDbContext>();

                foreach (var item in snapshot)
                {
                    LiveWaterReading? water = item.Station.Type is "WATER" or "HYBRID"
                        ? await waterQualityService.GetLiveWaterConditionsAsync(item.Station.Coordinates.Lat, item.Station.Coordinates.Lng, stoppingToken)
                        : null;

                    db.TelemetryRecords.Add(new TelemetryRecord
                    {
                        StationId = item.Station.Id,
                        StationName = item.Station.Name,
                        Lat = item.Station.Coordinates.Lat,
                        Lng = item.Station.Coordinates.Lng,
                        Pm25 = item.LiveAir?.Pm25,
                        Pm10 = item.LiveAir?.Pm10,
                        No2 = item.LiveAir?.No2,
                        So2 = item.LiveAir?.So2,
                        Co = item.LiveAir?.Co,
                        O3 = item.LiveAir?.O3,
                        UsAqi = item.LiveAir?.UsAqi,
                        Ph = water?.Ph,
                        Turbidity = water?.Turbidity,
                        DissolvedOxygen = water?.DissolvedOxygen,
                        Conductivity = water?.Conductivity,
                        WaterTempC = water?.WaterTempC,
                        RecordedAtUtc = DateTime.UtcNow
                    });

                    if (item.LiveAir?.UsAqi > 150)
                    {
                        db.Alerts.Add(new Alert
                        {
                            StationId = item.Station.Id,
                            StationName = item.Station.Name,
                            Type = "THRESHOLD_BREACH",
                            Severity = item.LiveAir.UsAqi > 200 ? "SEVERE" : "POOR",
                            Message = $"High AQI ({Math.Round(item.LiveAir.UsAqi)}) detected at {item.Station.Name}",
                            CreatedAtUtc = DateTime.UtcNow
                        });
                    }

                    if (water?.DissolvedOxygen < 5.0)
                    {
                        db.Alerts.Add(new Alert
                        {
                            StationId = item.Station.Id,
                            StationName = item.Station.Name,
                            Type = "THRESHOLD_BREACH",
                            Severity = "POOR",
                            Message = $"Low Dissolved Oxygen ({water.DissolvedOxygen} mg/L) at {item.Station.Name}",
                            CreatedAtUtc = DateTime.UtcNow
                        });
                    }
                }

                await db.SaveChangesAsync(stoppingToken);
                await hubContext.Clients.All.SendAsync("TelemetryUpdated", snapshot, stoppingToken);
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning(ex, "Error recording or broadcasting live telemetry");
            }
        }
    }
}
