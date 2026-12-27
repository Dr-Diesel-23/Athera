import type { AirParameters, WaterParameters } from '../utils/environmentalMath';

export interface LiveStationResponse {
  station: {
    id: string;
    name: string;
    type: string;
    zone: string;
    zoneLabel: string;
    status: string;
  };
  liveAir?: {
    pm25: number;
    pm10: number;
    no2: number;
    so2: number;
    co: number;
    o3: number;
    usAqi: number;
    observedAtUtc: string;
  } | null;
  liveWater?: {
    ph: number;
    turbidity: number;
    dissolvedOxygen: number;
    conductivity: number;
    waterTempC: number;
    precipitationMm: number;
    observedAtUtc: string;
  } | null;
}

export async function fetchLiveStations(): Promise<LiveStationResponse[]> {
  const res = await fetch('/api/spatial/stations');
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  return res.json();
}

export interface LiveLocationResponse {
  lat: number;
  lng: number;
  liveAir: LiveStationResponse['liveAir'];
  liveWater: LiveStationResponse['liveWater'];
  observedAtUtc: string;
}

export async function fetchLiveAtLocation(lat: number, lng: number): Promise<LiveLocationResponse> {
  const res = await fetch(`/api/spatial/live?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  return res.json();
}

export interface DailyHistoryPoint {
  date: string;
  pm25: number;
  o3: number;
  aqi: number;
}

export async function fetchLocationHistory(lat: number, lng: number, days = 14): Promise<DailyHistoryPoint[]> {
  const res = await fetch(`/api/spatial/history?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}&days=${days}`);
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  const data = await res.json();
  return data.history ?? [];
}

export interface RecordedTelemetryPoint {
  id: number;
  stationId: string;
  stationName: string;
  pm25?: number;
  pm10?: number;
  no2?: number;
  so2?: number;
  o3?: number;
  usAqi?: number;
  ph?: number;
  turbidity?: number;
  dissolvedOxygen?: number;
  recordedAtUtc: string;
}

export async function fetchRecordedTelemetry(limit = 24): Promise<RecordedTelemetryPoint[]> {
  const res = await fetch(`/api/telemetry/recorded?limit=${limit}`);
  if (!res.ok) throw new Error(`Backend returned ${res.status}`);
  return res.json();
}

export function mapStationsToSnapshot(
  stations: LiveStationResponse[],
  zone: string,
  fallbackAir: AirParameters,
  fallbackWater: WaterParameters
): { air: AirParameters; water: WaterParameters } {
  const filtered = zone === 'ALL'
    ? stations
    : stations.filter(s => s.station.zone === zone);

  const airNode = filtered.find(s => s.liveAir) ?? stations.find(s => s.liveAir);
  const waterNode = filtered.find(s => s.liveWater) ?? stations.find(s => s.liveWater);

  const air: AirParameters = airNode?.liveAir
    ? {
        ...fallbackAir,
        pm25: Math.round(airNode.liveAir.pm25 * 10) / 10,
        pm10: Math.round(airNode.liveAir.pm10 * 10) / 10,
        no2: Math.round(airNode.liveAir.no2 * 10) / 10,
        so2: Math.round(airNode.liveAir.so2 * 10) / 10,
        co: Math.round((airNode.liveAir.co / 1000) * 100) / 100, // µg/m³ -> mg/m³
        o3: Math.round(airNode.liveAir.o3 * 10) / 10,
      }
    : fallbackAir;

  const water: WaterParameters = waterNode?.liveWater
    ? {
        ...fallbackWater,
        ph: waterNode.liveWater.ph,
        turbidity: waterNode.liveWater.turbidity,
        dissolvedOxygen: waterNode.liveWater.dissolvedOxygen,
        conductivity: waterNode.liveWater.conductivity,
        waterTempC: waterNode.liveWater.waterTempC,
      }
    : fallbackWater;

  return { air, water };
}
