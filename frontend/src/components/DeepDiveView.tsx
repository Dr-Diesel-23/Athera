import React from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ScatterChart,
  Scatter,
  Cell,
} from 'recharts';
import { CheckCircle2, Droplets, Wind, XCircle } from 'lucide-react';
import {
  AQIResult,
  AirParameters,
  TelemetryReading,
  WQIResult,
  WaterParameters,
  getAqiSeverity,
} from '../utils/environmentalMath';

interface DeepDiveViewProps {
  mode: 'AIR' | 'WATER';
  aqi: AQIResult;
  wqi: WQIResult;
  air: AirParameters;
  water: WaterParameters;
  series: TelemetryReading[];
  dark: boolean;
}

export const DeepDiveView: React.FC<DeepDiveViewProps> = ({
  mode,
  aqi,
  wqi,
  air,
  water,
  series,
  dark,
}) => {
  const cardBg = dark ? 'bg-[#090c12] border-[#1d2533]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const dividerClass = dark ? 'divide-slate-800/60' : 'divide-slate-200';
  const isAir = mode === 'AIR';

  const barData = isAir
    ? aqi.subIndices.map((s) => ({
        name: s.label,
        score: s.subIndex,
        color: getAqiSeverity(s.subIndex).color,
        detail: `${s.value} ${s.unit}`,
      }))
    : wqi.contributions.map((c) => ({
        name: c.label,
        score: c.qiWi,
        color: c.sharePct > 30 ? '#F59E0B' : '#38BDF8',
        detail: `${c.sharePct}% share`,
      }));

  const scatterData = series
    .filter((s) => !s.isForecast)
    .map((s) =>
      isAir
        ? { x: s.air.humidity, y: s.air.pm25 }
        : { x: s.water.waterTempC, y: s.water.dissolvedOxygen }
    );

  const complianceRows = isAir
    ? [
        { param: 'PM2.5 (µg/m³)', current: air.pm25, cpcb: 60, epa: 35, who: 15 },
        { param: 'PM10 (µg/m³)', current: air.pm10, cpcb: 100, epa: 150, who: 45 },
        { param: 'NO₂ (µg/m³)', current: air.no2, cpcb: 80, epa: 100, who: 25 },
        { param: 'SO₂ (µg/m³)', current: air.so2, cpcb: 80, epa: 75, who: 40 },
        { param: 'CO (mg/m³)', current: air.co, cpcb: 2.0, epa: 10.0, who: 4.0 },
        { param: 'O₃ (µg/m³)', current: air.o3, cpcb: 100, epa: 140, who: 100 },
      ]
    : [
        { param: 'pH Level', current: water.ph, cpcb: 8.5, epa: 8.5, who: 8.5 },
        { param: 'TDS (mg/L)', current: water.tds, cpcb: 500, epa: 500, who: 600 },
        { param: 'Turbidity (NTU)', current: water.turbidity, cpcb: 5.0, epa: 1.0, who: 4.0 },
        { param: 'Dissolved O₂ (mg/L)', current: water.dissolvedOxygen, cpcb: 5.0, epa: 5.0, who: 6.0, minLimit: true },
        { param: 'Conductivity (µS/cm)', current: water.conductivity, cpcb: 300, epa: 500, who: 400 },
      ];

  const renderBadge = (pass: boolean) =>
    pass ? (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
          dark ? 'bg-emerald-500/15 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
        }`}
      >
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> PASS
      </span>
    ) : (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
          dark ? 'bg-rose-500/15 text-rose-400' : 'bg-rose-50 text-rose-700'
        }`}
      >
        <XCircle className="h-3 w-3" aria-hidden="true" /> EXCEED
      </span>
    );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5">
        {isAir ? (
          <Wind className="h-5 w-5 text-emerald-500" aria-hidden="true" />
        ) : (
          <Droplets className="h-5 w-5 text-sky-500" aria-hidden="true" />
        )}
        <div>
          <h2 className="text-lg font-bold tracking-tight text-balance">
            {isAir ? 'Air Quality Deep-Dive Analytics' : 'Water Quality Deep-Dive Analytics'}
          </h2>
          <p className={`text-xs ${mutedText}`}>
            {isAir
              ? 'CPCB sub-index breakdown, humidity-particulate correlation, and global compliance'
              : 'WAWQI weighted contributions (Qi × Wi), DO-temperature correlation, and drinking water compliance'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Sub-index / Weighted Contribution Bar Chart */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className={`rounded-2xl border p-5 ${cardBg}`}
        >
          <h3 className="text-sm font-semibold">
            {isAir ? 'Individual Pollutant Sub-Indices (Ip)' : 'Weighted WQI Contributions (Qi × Wi)'}
          </h3>
          <p className={`mt-0.5 text-xs ${mutedText}`}>
            {isAir
              ? `Dominant driver: ${aqi.dominantPollutant} (Ip = ${aqi.aqi})`
              : `Primary driver: ${wqi.primaryDriver} (${wqi.primaryDriverValue} ${wqi.primaryDriverUnit})`}
          </p>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} layout="vertical" margin={{ left: 10, right: 20 }}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={dark ? '#1d2533' : '#E2E8F0'}
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={104}
                  tick={{
                    fill: dark ? '#CBD5E1' : '#334155',
                    fontSize: 11,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: dark ? '#090c12' : '#FFFFFF',
                    borderColor: dark ? '#1d2533' : '#CBD5E1',
                    color: dark ? '#F1F5F9' : '#0F172A',
                    borderRadius: 10,
                    fontSize: 12,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Bar dataKey="score" radius={[0, 6, 6, 0]}>
                  {barData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        {/* Correlation Scatter Plot */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05 }}
          className={`rounded-2xl border p-5 ${cardBg}`}
        >
          <h3 className="text-sm font-semibold">
            {isAir ? 'PM2.5 vs. Relative Humidity' : 'Dissolved Oxygen vs. Water Temperature'}
          </h3>
          <p className={`mt-0.5 text-xs ${mutedText}`}>
            {isAir
              ? 'Observed 24-point scatter distribution showing hygroscopic aerosol correlation'
              : 'Observed 24-point scatter distribution showing thermal solubility decay'}
          </p>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, bottom: 10, left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={dark ? '#1d2533' : '#E2E8F0'} />
                <XAxis
                  type="number"
                  dataKey="x"
                  name={isAir ? 'Humidity' : 'Water Temp'}
                  unit={isAir ? '%' : '°C'}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name={isAir ? 'PM2.5' : 'DO'}
                  unit={isAir ? ' µg/m³' : ' mg/L'}
                  tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: dark ? '#090c12' : '#FFFFFF',
                    borderColor: dark ? '#1d2533' : '#CBD5E1',
                    color: dark ? '#F1F5F9' : '#0F172A',
                    borderRadius: 10,
                    fontSize: 12,
                    fontFamily: 'IBM Plex Mono',
                  }}
                />
                <Scatter data={scatterData} fill={isAir ? '#F59E0B' : '#38BDF8'} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </motion.section>
      </div>

      {/* Regulatory Compliance Matrix */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, delay: 0.1 }}
        className={`rounded-2xl border p-5 ${cardBg}`}
      >
        <h3 className="text-sm font-semibold">Regulatory Compliance Matrix</h3>
        <p className={`mt-0.5 text-xs ${mutedText}`}>
          Live zone mean compared against CPCB (India), US EPA, and WHO permissible limits
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr
                className={`border-b font-mono uppercase tracking-wider ${mutedText} ${
                  dark ? 'border-[#1d2533]' : 'border-slate-200'
                }`}
              >
                <th className="py-2.5 pr-4">Parameter</th>
                <th className="py-2.5 pr-4">Live Value</th>
                <th className="py-2.5 pr-4">CPCB Limit</th>
                <th className="py-2.5 pr-4">CPCB Status</th>
                <th className="py-2.5 pr-4">US EPA Limit</th>
                <th className="py-2.5 pr-4">WHO Limit</th>
                <th className="py-2.5">WHO Status</th>
              </tr>
            </thead>
            <tbody className={`divide-y font-mono tabular-nums ${dividerClass}`}>
              {complianceRows.map((row) => {
                const cpcbPass = row.minLimit ? row.current >= row.cpcb : row.current <= row.cpcb;
                const whoPass = row.minLimit ? row.current >= row.who : row.current <= row.who;
                return (
                  <tr
                    key={row.param}
                    className={`transition-colors ${
                      dark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pr-4 font-sans font-medium">{row.param}</td>
                    <td className="py-3 pr-4 font-bold">{row.current}</td>
                    <td className={`py-3 pr-4 ${mutedText}`}>
                      {row.minLimit ? `≥ ${row.cpcb}` : `≤ ${row.cpcb}`}
                    </td>
                    <td className="py-3 pr-4">{renderBadge(cpcbPass)}</td>
                    <td className={`py-3 pr-4 ${mutedText}`}>
                      {row.minLimit ? `≥ ${row.epa}` : `≤ ${row.epa}`}
                    </td>
                    <td className={`py-3 pr-4 ${mutedText}`}>
                      {row.minLimit ? `≥ ${row.who}` : `≤ ${row.who}`}
                    </td>
                    <td className="py-3">{renderBadge(whoPass)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.section>
    </div>
  );
};

