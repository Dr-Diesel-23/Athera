namespace Aethera.Api.Models;

public sealed record Coordinates(double Lat, double Lng);
public sealed record MapPosition(double X, double Y);

public sealed record SensorNodeDto(
    string Id,
    string Name,
    string Type,
    string Zone,
    string ZoneLabel,
    Coordinates Coordinates,
    MapPosition MapPos,
    string Status,
    int BatteryPercent,
    double SolarVoltage,
    string Protocol,
    int RssiDbm,
    int LastPingSecondsAgo,
    string FirmwareVersion,
    string HardwareStack,
    double KalmanNoiseReductionPct,
    string CalibrationOffset
);

public sealed record AirParametersDto(
    double Pm25,
    double Pm10,
    double No2,
    double So2,
    double Co,
    double O3,
    double TempC,
    double Humidity
);

public sealed record WaterParametersDto(
    double Ph,
    double Tds,
    double Turbidity,
    double DissolvedOxygen,
    double Conductivity,
    double WaterTempC
);

public sealed record SimulationRequest(
    AirParametersDto Air,
    WaterParametersDto Water
);

public sealed record SimulationResponse(
    double Aqi,
    string AqiSeverity,
    double Wqi,
    string WqiSeverity,
    DateTime CalculatedAtUtc
);
