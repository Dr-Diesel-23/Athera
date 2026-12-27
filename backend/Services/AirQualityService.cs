using System.Text.Json;
using Aethera.Api.Models;

namespace Aethera.Api.Services;

public sealed class AirQualityService(HttpClient httpClient, ILogger<AirQualityService> logger)
{
    public static readonly SensorNodeDto[] BaseStations =
    [
        new("A-01", "Peenya Stage-2 Stack", "AIR", "ZONE_01", "Peenya Industrial",
            new(13.0285, 77.5197), new(22, 26), "ONLINE", 94, 13.6, "LoRaWAN", -68, 4,
            "v2.4.1", "ESP32-S3 + PMS5003 + MQ-135", 91.4, "+1.2 µg/m³"),
        new("A-02", "Peenya Foundry Gate", "AIR", "ZONE_01", "Peenya Industrial",
            new(13.0342, 77.5261), new(30, 20), "ONLINE", 87, 13.2, "LoRaWAN", -74, 6,
            "v2.4.1", "ESP32-S3 + SDS011 + NO2-B43F", 89.2, "-0.8 µg/m³"),
        new("H-01", "Yeshwanthpur Eco-Hub", "HYBRID", "ZONE_01", "Peenya Industrial",
            new(13.0221, 77.5418), new(37, 31), "ONLINE", 98, 14.1, "MQTT-TLS", -59, 2,
            "v2.4.3", "RPi Zero 2W + PMS7003 + Atlas pH", 94.6, "+0.4 µg/m³"),
        new("W-01", "Bellandur Inlet Weir", "WATER", "ZONE_02", "Bellandur Basin",
            new(12.9369, 77.6691), new(72, 52), "ONLINE", 76, 12.8, "LoRaWAN", -79, 8,
            "v2.4.0", "ESP32 + Atlas pH/DO + Turbidity", 88.5, "+0.1 pH")
    ];

    public async Task<LiveAirReading?> GetLiveAirQualityAsync(double lat, double lng, CancellationToken ct = default)
    {
        var url = $"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat.ToString(System.Globalization.CultureInfo.InvariantCulture)}&longitude={lng.ToString(System.Globalization.CultureInfo.InvariantCulture)}&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi";
        try
        {
            using var response = await httpClient.GetAsync(url, ct);
            response.EnsureSuccessStatusCode();
            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

            if (!doc.RootElement.TryGetProperty("current", out var current))
                return null;

            return new LiveAirReading(
                Pm25: current.TryGetProperty("pm2_5", out var pm25) ? pm25.GetDouble() : 0,
                Pm10: current.TryGetProperty("pm10", out var pm10) ? pm10.GetDouble() : 0,
                No2: current.TryGetProperty("nitrogen_dioxide", out var no2) ? no2.GetDouble() : 0,
                So2: current.TryGetProperty("sulphur_dioxide", out var so2) ? so2.GetDouble() : 0,
                Co: current.TryGetProperty("carbon_monoxide", out var co) ? co.GetDouble() : 0,
                O3: current.TryGetProperty("ozone", out var o3) ? o3.GetDouble() : 0,
                UsAqi: current.TryGetProperty("us_aqi", out var aqi) ? aqi.GetDouble() : 0,
                ObservedAtUtc: DateTime.UtcNow
            );
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to fetch Open-Meteo air quality for ({Lat}, {Lng})", lat, lng);
            return null;
        }
    }

    public async Task<IReadOnlyList<LiveStationTelemetry>> GetAllLiveStationsAsync(CancellationToken ct = default)
    {
        var tasks = BaseStations.Select(async station =>
        {
            var air = await GetLiveAirQualityAsync(station.Coordinates.Lat, station.Coordinates.Lng, ct);
            return new LiveStationTelemetry(station, air);
        });

        return await Task.WhenAll(tasks);
    }

    public async Task<IReadOnlyList<DailyAirHistoryPoint>> GetHistoryAsync(double lat, double lng, int days = 14, CancellationToken ct = default)
    {
        var clampedDays = Math.Clamp(days, 1, 14);
        var url = $"https://air-quality-api.open-meteo.com/v1/air-quality?latitude={lat.ToString(System.Globalization.CultureInfo.InvariantCulture)}&longitude={lng.ToString(System.Globalization.CultureInfo.InvariantCulture)}&past_days={clampedDays}&hourly=pm2_5,ozone,us_aqi";
        try
        {
            using var response = await httpClient.GetAsync(url, ct);
            response.EnsureSuccessStatusCode();
            await using var stream = await response.Content.ReadAsStreamAsync(ct);
            using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: ct);

            if (!doc.RootElement.TryGetProperty("hourly", out var hourly))
                return [];

            var times = hourly.GetProperty("time").EnumerateArray().Select(e => e.GetString() ?? "").ToArray();
            var pm25s = hourly.GetProperty("pm2_5").EnumerateArray().Select(e => e.ValueKind == JsonValueKind.Number ? e.GetDouble() : 0).ToArray();
            var o3s = hourly.GetProperty("ozone").EnumerateArray().Select(e => e.ValueKind == JsonValueKind.Number ? e.GetDouble() : 0).ToArray();
            var aqis = hourly.GetProperty("us_aqi").EnumerateArray().Select(e => e.ValueKind == JsonValueKind.Number ? e.GetDouble() : 0).ToArray();

            return times
                .Select((t, i) => (Date: t.Length >= 10 ? t[..10] : t, Pm25: pm25s[i], O3: o3s[i], Aqi: aqis[i]))
                .GroupBy(x => x.Date)
                .TakeLast(clampedDays)
                .Select(g => new DailyAirHistoryPoint(
                    g.Key,
                    Math.Round(g.Average(x => x.Pm25), 1),
                    Math.Round(g.Average(x => x.O3), 1),
                    Math.Round(g.Average(x => x.Aqi), 0)))
                .ToArray();
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Failed to fetch Open-Meteo history for ({Lat}, {Lng})", lat, lng);
            return [];
        }
    }
}

public sealed record DailyAirHistoryPoint(
    string Date,
    double Pm25,
    double O3,
    double Aqi
);

public sealed record LiveAirReading(
    double Pm25,
    double Pm10,
    double No2,
    double So2,
    double Co,
    double O3,
    double UsAqi,
    DateTime ObservedAtUtc
);

public sealed record LiveStationTelemetry(
    SensorNodeDto Station,
    LiveAirReading? LiveAir
);
