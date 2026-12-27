// Athera — Exact CPCB AQI & WAWQI Mathematical Calculation Engine

export type SeverityLevel =
  | 'GOOD'
  | 'SATISFACTORY'
  | 'MODERATE'
  | 'POOR'
  | 'SEVERE';

export interface SeverityMeta {
  level: SeverityLevel;
  label: string;
  waterLabel: string;
  color: string;
  bgTint: string;
  borderTint: string;
}

export const SEVERITY_PALETTE: Record<SeverityLevel, SeverityMeta> = {
  GOOD: {
    level: 'GOOD',
    label: 'GOOD',
    waterLabel: 'EXCELLENT / POTABLE',
    color: '#10B981',
    bgTint: 'rgba(16, 185, 129, 0.12)',
    borderTint: 'rgba(16, 185, 129, 0.35)',
  },
  SATISFACTORY: {
    level: 'SATISFACTORY',
    label: 'SATISFACTORY',
    waterLabel: 'GOOD / FAIR',
    color: '#84CC16',
    bgTint: 'rgba(132, 204, 22, 0.12)',
    borderTint: 'rgba(132, 204, 22, 0.35)',
  },
  MODERATE: {
    level: 'MODERATE',
    label: 'MODERATE',
    waterLabel: 'POOR / FILTRATION REQ.',
    color: '#F59E0B',
    bgTint: 'rgba(245, 158, 11, 0.12)',
    borderTint: 'rgba(245, 158, 11, 0.35)',
  },
  POOR: {
    level: 'POOR',
    label: 'POOR',
    waterLabel: 'VERY POOR',
    color: '#F97316',
    bgTint: 'rgba(249, 115, 22, 0.12)',
    borderTint: 'rgba(249, 115, 22, 0.35)',
  },
  SEVERE: {
    level: 'SEVERE',
    label: 'SEVERE',
    waterLabel: 'UNSUITABLE FOR DRINKING',
    color: '#EF4444',
    bgTint: 'rgba(239, 68, 68, 0.12)',
    borderTint: 'rgba(239, 68, 68, 0.35)',
  },
};

export interface AirParameters {
  pm25: number; // µg/m³
  pm10: number; // µg/m³
  no2: number;  // µg/m³
  so2: number;  // µg/m³
  co: number;   // mg/m³
  o3: number;   // µg/m³
  tempC: number;
  humidity: number;
}

export interface WaterParameters {
  ph: number;
  tds: number;              // mg/L
  turbidity: number;        // NTU
  dissolvedOxygen: number;  // mg/L
  conductivity: number;     // µS/cm
  waterTempC: number;
}

export interface SensorNode {
  id: string;
  name: string;
  type: 'AIR' | 'WATER' | 'HYBRID';
  zone: ZoneId;
  zoneLabel: string;
  coordinates: { lat: number; lng: number };
  mapPos: { x: number; y: number }; // normalized 0..100 for stylized geo-grid
  status: 'ONLINE' | 'CALIBRATING' | 'OFFLINE';
  batteryPercent: number;
  solarVoltage: number;
  protocol: 'LoRaWAN' | 'MQTT-TLS';
  rssiDbm: number;
  lastPingSecondsAgo: number;
  firmwareVersion: string;
  hardwareStack: string;
  kalmanNoiseReductionPct: number;
  calibrationOffset: string;
}

export interface TelemetryReading {
  timestamp: string;
  label: string;
  air: AirParameters;
  water: WaterParameters;
  computedAqi: number;
  computedWqi: number;
  isAnomalyFiltered: boolean;
  isForecast?: boolean;
  aqiUpper?: number;
  aqiLower?: number;
  wqiUpper?: number;
  wqiLower?: number;
}

export type ZoneId = 'ALL' | 'ZONE_01' | 'ZONE_02' | 'ZONE_03' | 'ZONE_04';

export interface ZoneMeta {
  id: ZoneId;
  shortName: string;
  name: string;
  focus: string;
}

export const ZONES: ZoneMeta[] = [
  { id: 'ALL', shortName: 'All Zones', name: 'All Zones (Aggregated Mean)', focus: 'City-Wide Mesh' },
  { id: 'ZONE_01', shortName: 'Peenya', name: 'Zone 01: Peenya Industrial Corridor', focus: 'High Air Load' },
  { id: 'ZONE_02', shortName: 'Bellandur Basin', name: 'Zone 02: Bellandur & Ulsoor Lake Basin', focus: 'Water Focus' },
  { id: 'ZONE_03', shortName: 'Electronic City', name: 'Zone 03: Electronic City Tech Park', focus: 'Baseline Control' },
  { id: 'ZONE_04', shortName: 'Silk Board', name: 'Zone 04: Silk Board Traffic Junction', focus: 'Vehicular Spike' },
];

// ---------------------------------------------------------------------------
// 1. EXACT CPCB AQI LINEAR SUB-INDEX BREAKPOINT ENGINE
// ---------------------------------------------------------------------------

interface Breakpoint {
  bpLo: number;
  bpHi: number;
  iLo: number;
  iHi: number;
}

const CPCB_BREAKPOINTS: Record<'pm25' | 'pm10' | 'no2' | 'so2' | 'co' | 'o3', Breakpoint[]> = {
  pm25: [
    { bpLo: 0, bpHi: 30, iLo: 0, iHi: 50 },
    { bpLo: 31, bpHi: 60, iLo: 51, iHi: 100 },
    { bpLo: 61, bpHi: 90, iLo: 101, iHi: 200 },
    { bpLo: 91, bpHi: 120, iLo: 201, iHi: 300 },
    { bpLo: 121, bpHi: 250, iLo: 301, iHi: 400 },
    { bpLo: 251, bpHi: 500, iLo: 401, iHi: 500 },
  ],
  pm10: [
    { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
    { bpLo: 51, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 101, bpHi: 250, iLo: 101, iHi: 200 },
    { bpLo: 251, bpHi: 350, iLo: 201, iHi: 300 },
    { bpLo: 351, bpHi: 430, iLo: 301, iHi: 400 },
    { bpLo: 431, bpHi: 600, iLo: 401, iHi: 500 },
  ],
  no2: [
    { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
    { bpLo: 41, bpHi: 80, iLo: 51, iHi: 100 },
    { bpLo: 81, bpHi: 180, iLo: 101, iHi: 200 },
    { bpLo: 181, bpHi: 280, iLo: 201, iHi: 300 },
    { bpLo: 281, bpHi: 400, iLo: 301, iHi: 400 },
    { bpLo: 401, bpHi: 600, iLo: 401, iHi: 500 },
  ],
  so2: [
    { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
    { bpLo: 41, bpHi: 80, iLo: 51, iHi: 100 },
    { bpLo: 81, bpHi: 380, iLo: 101, iHi: 200 },
    { bpLo: 381, bpHi: 800, iLo: 201, iHi: 300 },
    { bpLo: 801, bpHi: 1600, iLo: 301, iHi: 400 },
    { bpLo: 1601, bpHi: 2000, iLo: 401, iHi: 500 },
  ],
  co: [
    { bpLo: 0, bpHi: 1.0, iLo: 0, iHi: 50 },
    { bpLo: 1.1, bpHi: 2.0, iLo: 51, iHi: 100 },
    { bpLo: 2.1, bpHi: 10.0, iLo: 101, iHi: 200 },
    { bpLo: 10.1, bpHi: 17.0, iLo: 201, iHi: 300 },
    { bpLo: 17.1, bpHi: 34.0, iLo: 301, iHi: 400 },
    { bpLo: 34.1, bpHi: 50.0, iLo: 401, iHi: 500 },
  ],
  o3: [
    { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
    { bpLo: 51, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 101, bpHi: 168, iLo: 101, iHi: 200 },
    { bpLo: 169, bpHi: 208, iLo: 201, iHi: 300 },
    { bpLo: 209, bpHi: 748, iLo: 301, iHi: 400 },
    { bpLo: 749, bpHi: 1000, iLo: 401, iHi: 500 },
  ],
};

export function calculateSubIndex(
  pollutant: keyof typeof CPCB_BREAKPOINTS,
  concentration: number
): number {
  const c = Math.max(0, concentration);
  const bps = CPCB_BREAKPOINTS[pollutant];

  for (let i = 0; i < bps.length; i++) {
    const bp = bps[i];
    const nextLo = i < bps.length - 1 ? bps[i + 1].bpLo : Infinity;
    if (c <= bp.bpHi || (c > bp.bpHi && c < nextLo)) {
      const clamped = Math.min(c, bp.bpHi);
      const val = ((bp.iHi - bp.iLo) / (bp.bpHi - bp.bpLo)) * (clamped - bp.bpLo) + bp.iLo;
      return Math.round(val);
    }
  }
  return 500;
}

export interface AQIResult {
  aqi: number;
  category: SeverityLevel;
  label: string;
  color: string;
  bgTint: string;
  advisory: string;
  dominantPollutant: string;
  dominantKey: keyof typeof CPCB_BREAKPOINTS;
  dominantValue: number;
  dominantUnit: string;
  whoMultiple: number;
  subIndices: {
    key: keyof typeof CPCB_BREAKPOINTS;
    label: string;
    value: number;
    unit: string;
    subIndex: number;
    limit: number;
  }[];
}

export function getAqiSeverity(aqi: number): SeverityMeta {
  if (aqi <= 50) return SEVERITY_PALETTE.GOOD;
  if (aqi <= 100) return SEVERITY_PALETTE.SATISFACTORY;
  if (aqi <= 200) return SEVERITY_PALETTE.MODERATE;
  if (aqi <= 300) return SEVERITY_PALETTE.POOR;
  return SEVERITY_PALETTE.SEVERE;
}

export function getAqiAdvisory(aqi: number): string {
  if (aqi <= 50) return 'Minimal health impact. Ideal conditions for outdoor activity and natural ventilation.';
  if (aqi <= 100) return 'Minor breathing discomfort to sensitive people with chronic respiratory conditions.';
  if (aqi <= 200) return 'Sensitive groups should reduce prolonged outdoor exertion. Consider HEPA filtration indoors.';
  if (aqi <= 300) return 'Breathing discomfort to most people on prolonged exposure. Avoid heavy outdoor exercise.';
  return 'Health alert: serious respiratory effects likely. Stay indoors and keep air purifiers active.';
}

export function calculateAQI(air: AirParameters): AQIResult {
  const subIndices = [
    { key: 'pm25' as const, label: 'PM2.5', value: air.pm25, unit: 'µg/m³', subIndex: calculateSubIndex('pm25', air.pm25), limit: 60 },
    { key: 'pm10' as const, label: 'PM10', value: air.pm10, unit: 'µg/m³', subIndex: calculateSubIndex('pm10', air.pm10), limit: 100 },
    { key: 'no2' as const, label: 'NO₂', value: air.no2, unit: 'µg/m³', subIndex: calculateSubIndex('no2', air.no2), limit: 80 },
    { key: 'so2' as const, label: 'SO₂', value: air.so2, unit: 'µg/m³', subIndex: calculateSubIndex('so2', air.so2), limit: 80 },
    { key: 'co' as const, label: 'CO', value: air.co, unit: 'mg/m³', subIndex: calculateSubIndex('co', air.co), limit: 2.0 },
    { key: 'o3' as const, label: 'O₃', value: air.o3, unit: 'µg/m³', subIndex: calculateSubIndex('o3', air.o3), limit: 100 },
  ];

  const dominant = subIndices.reduce((max, item) => (item.subIndex > max.subIndex ? item : max), subIndices[0]);
  const sev = getAqiSeverity(dominant.subIndex);
  const whoPm25Limit = 15; // WHO 24h PM2.5 guideline (µg/m³)

  return {
    aqi: dominant.subIndex,
    category: sev.level,
    label: sev.label,
    color: sev.color,
    bgTint: sev.bgTint,
    advisory: getAqiAdvisory(dominant.subIndex),
    dominantPollutant: dominant.label,
    dominantKey: dominant.key,
    dominantValue: dominant.value,
    dominantUnit: dominant.unit,
    whoMultiple: Number((air.pm25 / whoPm25Limit).toFixed(1)),
    subIndices,
  };
}

// ---------------------------------------------------------------------------
// 2. EXACT WAWQI (Weighted Arithmetic Water Quality Index) ENGINE
// ---------------------------------------------------------------------------

interface WqiStandard {
  key: 'ph' | 'tds' | 'turbidity' | 'dissolvedOxygen' | 'conductivity';
  label: string;
  unit: string;
  si: number;     // Permissible limit
  vIdeal: number; // Ideal value
}

const WQI_STANDARDS: WqiStandard[] = [
  { key: 'ph', label: 'pH', unit: 'pH', si: 8.5, vIdeal: 7.0 },
  { key: 'tds', label: 'TDS', unit: 'mg/L', si: 500, vIdeal: 0 },
  { key: 'turbidity', label: 'Turbidity', unit: 'NTU', si: 5.0, vIdeal: 0 },
  { key: 'dissolvedOxygen', label: 'Dissolved O₂', unit: 'mg/L', si: 5.0, vIdeal: 14.6 },
  { key: 'conductivity', label: 'Elec. Conductivity', unit: 'µS/cm', si: 300, vIdeal: 0 },
];

export interface WQIResult {
  wqi: number;
  category: SeverityLevel;
  label: string;
  advisory: string;
  color: string;
  bgTint: string;
  primaryDriver: string;
  primaryDriverValue: number;
  primaryDriverUnit: string;
  contributions: {
    key: WqiStandard['key'];
    label: string;
    value: number;
    unit: string;
    si: number;
    qi: number;
    wi: number;
    qiWi: number;
    sharePct: number;
  }[];
}

export function getWqiSeverity(wqi: number): SeverityMeta {
  if (wqi <= 25) return SEVERITY_PALETTE.GOOD;
  if (wqi <= 50) return SEVERITY_PALETTE.SATISFACTORY;
  if (wqi <= 75) return SEVERITY_PALETTE.MODERATE;
  if (wqi <= 100) return SEVERITY_PALETTE.POOR;
  return SEVERITY_PALETTE.SEVERE;
}

export function getWqiAdvisory(wqi: number): string {
  if (wqi <= 25) return 'Water is potable and meets BIS/WHO drinking standards with minimal treatment.';
  if (wqi <= 50) return 'Acceptable quality. Standard chlorination or basic carbon filtration recommended.';
  if (wqi <= 75) return 'Requires RO/UV filtration and sedimentation prior to domestic consumption.';
  if (wqi <= 100) return 'Very poor quality. Unfit for direct drinking; multi-stage industrial treatment needed.';
  return 'Unsuitable for drinking or aquatic health. Immediate discharge containment & remediation required.';
}

export function calculateWQI(water: WaterParameters): WQIResult {
  // Proportionality constant K = 1 / sum(1 / Si)
  const sumInvSi = WQI_STANDARDS.reduce((acc, s) => acc + 1 / s.si, 0);
  const K = 1 / sumInvSi;

  const raw = WQI_STANDARDS.map((s) => {
    const vi = water[s.key];
    // For DO (where ideal > permissible), quality rating decreases as DO rises toward ideal
    const qi =
      s.key === 'dissolvedOxygen'
        ? Math.max(0, (100 * (s.vIdeal - vi)) / (s.vIdeal - s.si))
        : Math.max(0, Math.abs((100 * (vi - s.vIdeal)) / (s.si - s.vIdeal)));
    const wi = K / s.si;
    const qiWi = qi * wi;
    return {
      key: s.key,
      label: s.label,
      value: vi,
      unit: s.unit,
      si: s.si,
      qi: Number(qi.toFixed(1)),
      wi: Number(wi.toFixed(4)),
      qiWi: Number(qiWi.toFixed(2)),
    };
  });

  const sumWi = raw.reduce((acc, r) => acc + r.wi, 0);
  const sumQiWi = raw.reduce((acc, r) => acc + r.qiWi, 0);
  const wqi = Number((sumQiWi / sumWi).toFixed(1));
  const sev = getWqiSeverity(wqi);

  const contributions = raw.map((r) => ({
    ...r,
    sharePct: sumQiWi > 0 ? Number(((r.qiWi / sumQiWi) * 100).toFixed(1)) : 0,
  }));

  const primary = contributions.reduce((max, item) => (item.qiWi > max.qiWi ? item : max), contributions[0]);

  return {
    wqi,
    category: sev.level,
    label: sev.waterLabel,
    advisory: getWqiAdvisory(wqi),
    color: sev.color,
    bgTint: sev.bgTint,
    primaryDriver: primary.label,
    primaryDriverValue: primary.value,
    primaryDriverUnit: primary.unit,
    contributions,
  };
}
