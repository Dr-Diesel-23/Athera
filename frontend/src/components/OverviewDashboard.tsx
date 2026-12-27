import { useMemo, useState, useEffect, useRef, useId } from 'react';
import { Activity, ArrowDownRight, ArrowUpRight, Droplets, Gauge, Radio, Wind, X, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AnimatePresence, motion } from 'framer-motion';
import type { AQIResult, WQIResult, AirParameters, WaterParameters, TelemetryReading } from '../utils/environmentalMath';
import type { EventLogEntry, SENSOR_NODES } from '../data/mockData';
import { AnimatedNumber } from './AnimatedNumber';
import { PillGroup } from '../site/MotionControls';

type Props = {
  aqi: AQIResult; wqi: WQIResult; air: AirParameters; water: WaterParameters;
  series: TelemetryReading[]; events: EventLogEntry[]; nodes: typeof SENSOR_NODES;
  onNavigate: (view: 'air' | 'water' | 'map') => void;
};
type Reading = { label: string; name: string; value: number; unit: string; group: 'Air' | 'Water'; source: string };
const specs: Record<string, { limit: string; hardware: string }> = {
  'PM2.5': { limit: '<60 µg/m³', hardware: 'PMS5003 laser scattering' },
  'PM10': { limit: '<100 µg/m³', hardware: 'SDS011 optical counter' },
  'NO₂': { limit: '<80 µg/m³', hardware: 'Alphasense NO2-B43F' },
  'SO₂': { limit: '<80 µg/m³', hardware: 'SO2-B4 electrochemical' },
  'CO': { limit: '<2.0 mg/m³', hardware: 'MICS-6814 MOS array' },
  'O₃': { limit: '<100 µg/m³', hardware: 'OX-B431 oxidizing cell' },
  'pH': { limit: '6.5–8.5', hardware: 'Atlas EZO glass probe' },
  'TDS': { limit: '<500 mg/L', hardware: 'DFRobot analog TDS' },
  'Turbidity': { limit: '<5.0 NTU', hardware: 'SEN0189 nephelometric' },
  'DO': { limit: '>5.0 mg/L', hardware: 'Atlas optical DO probe' },
  'EC': { limit: '<300 µS/cm', hardware: 'Atlas conductivity probe' },
  'Water temp': { limit: '<30 °C', hardware: 'DS18B20 stainless probe' },
};

export function OverviewDashboard({ aqi, wqi, air, water, series, events, nodes, onNavigate }: Props) {
  const [metric, setMetric] = useState<'air' | 'water'>('air');
  const [forecast, setForecast] = useState(true);
  const [eventFilter, setEventFilter] = useState<'ALL' | 'THRESHOLD_BREACH' | 'ML_ANOMALY'>('ALL');
  const [selected, setSelected] = useState<Reading | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!selected) return;
    closeRef.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelected(null);
      if (e.key === 'Tab') { e.preventDefault(); closeRef.current?.focus(); }
    };
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); previousFocus.current?.focus(); };
  }, [selected]);
  const chart = useMemo(() => series.map(r => ({
    label: r.label,
    actual: !r.isForecast ? (metric === 'air' ? r.computedAqi : r.computedWqi) : null,
    projected: r.isForecast ? (metric === 'air' ? r.computedAqi : r.computedWqi) : null,
    isForecast: r.isForecast,
  })), [series, metric]);
  const readings: Reading[] = [
    { label: 'PM2.5', name: 'Fine particulates', value: air.pm25, unit: 'µg/m³', group: 'Air', source: 'pm25' },
    { label: 'PM10', name: 'Coarse particulates', value: air.pm10, unit: 'µg/m³', group: 'Air', source: 'pm10' },
    { label: 'NO₂', name: 'Nitrogen dioxide', value: air.no2, unit: 'µg/m³', group: 'Air', source: 'no2' },
    { label: 'SO₂', name: 'Sulfur dioxide', value: air.so2, unit: 'µg/m³', group: 'Air', source: 'so2' },
    { label: 'CO', name: 'Carbon monoxide', value: air.co, unit: 'mg/m³', group: 'Air', source: 'co' },
    { label: 'O₃', name: 'Ground-level ozone', value: air.o3, unit: 'µg/m³', group: 'Air', source: 'o3' },
    { label: 'pH', name: 'Water acidity', value: water.ph, unit: 'pH', group: 'Water', source: 'ph' },
    { label: 'TDS', name: 'Dissolved solids', value: water.tds, unit: 'mg/L', group: 'Water', source: 'tds' },
    { label: 'Turbidity', name: 'Water clarity', value: water.turbidity, unit: 'NTU', group: 'Water', source: 'turbidity' },
    { label: 'DO', name: 'Dissolved oxygen', value: water.dissolvedOxygen, unit: 'mg/L', group: 'Water', source: 'dissolvedOxygen' },
    { label: 'EC', name: 'Conductivity', value: water.conductivity, unit: 'µS/cm', group: 'Water', source: 'conductivity' },
    { label: 'Water temp', name: 'Water temperature', value: water.waterTempC, unit: '°C', group: 'Water', source: 'waterTempC' },
  ];
  const selectedHistory = selected ? series.filter(r => !r.isForecast).slice(-12).map(r => ({
    v: selected.group === 'Air' ? r.air[selected.source as keyof AirParameters] : r.water[selected.source as keyof WaterParameters],
  })) : [];
  const visibleEvents = events.filter(e => eventFilter === 'ALL' || e.category === eventFilter);
  const online = nodes.filter(n => n.status === 'ONLINE').length;
  const chartColor = metric === 'air' ? '#239879' : '#3188bb';
  return (
    <div className="overview-dashboard">
      <div className="condition-grid">
        {([
          { id: 'air', title: 'Air quality', code: 'AQI', value: aqi.aqi, decimals: 0, status: aqi.label, color: aqi.color, driver: aqi.dominantPollutant, icon: Wind },
          { id: 'water', title: 'Water quality', code: 'WQI', value: wqi.wqi, decimals: 1, status: wqi.label, color: wqi.color, driver: wqi.primaryDriver, icon: Droplets },
        ] as const).map(item => {
          const Icon = item.icon;
          const values = series.filter(r => !r.isForecast).slice(-20).map(r => ({ v: item.id === 'air' ? r.computedAqi : r.computedWqi }));
          return <section key={item.id} className={`condition-card ${item.id}`}>
            <div className="condition-top">
              <span className="condition-icon"><Icon size={21} strokeWidth={1.8} /></span>
              <span className="condition-code">{item.code} / INDEX</span>
            </div>
            <div className="condition-main">
              <div>
                <h2>{item.title}</h2>
                <div className="condition-value"><AnimatedNumber value={item.value} decimals={item.decimals} /></div>
              </div>
              <div className="mini-chart" aria-hidden="true">
                <AreaChartFallback values={values} color={item.id === 'air' ? '#57d6a0' : '#3188bb'} />
              </div>
            </div>
            <div className="condition-foot">
              <span className="status-chip" style={{ '--status': item.color } as React.CSSProperties}><i />{item.status}</span>
              <span className="condition-driver">Driver · {item.driver}</span>
              <button onClick={() => onNavigate(item.id)} className="card-arrow" aria-label={`Open ${item.title} analysis`}><ArrowUpRight size={17} /></button>
            </div>
          </section>;
        })}
      </div>
      <div className="analysis-grid">
        <section className="surface trend-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">Trend analysis</span><h2>Quality over time</h2><p>Observed readings and projected conditions</p></div>
            <PillGroup label="Chart metric" value={metric === 'air' ? 'Air' : 'Water'} options={['Air', 'Water']}
              onChange={v => setMetric(v === 'Air' ? 'air' : 'water')} />
          </div>
          <div className="trend-chart">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={chart} margin={{ top: 12, right: 12, left: -22, bottom: 0 }}>
                <defs><linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={chartColor} stopOpacity=".25" /><stop offset="100%" stopColor={chartColor} stopOpacity=".015" /></linearGradient></defs>
                <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="3 4" />
                <XAxis dataKey="label" tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={28} />
                <YAxis tick={{ fill: 'var(--muted)', fontSize: 10 }} axisLine={false} tickLine={false} width={48} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 10, color: 'var(--ink)', fontSize: 12 }} />
                <Area type="monotone" dataKey="actual" name="Observed" stroke={chartColor} strokeWidth={2.5} fill="url(#trend-fill)" isAnimationActive={false} />
                {forecast && <Line type="monotone" dataKey="projected" name="Forecast" stroke={chartColor} strokeWidth={2.5} strokeDasharray="5 5" dot={false} isAnimationActive={false} />}
              </ComposedChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footer"><span><i style={{ background: chartColor }} />Observed</span>
            <label><input type="checkbox" checked={forecast} onChange={e => setForecast(e.target.checked)} /> Show forecast</label></div>
        </section>
        <section className="surface activity-panel">
          <div className="panel-heading"><div><span className="eyebrow">Monitoring log</span><h2>Recent events</h2></div><Activity size={19} className="muted-icon" /></div>
          <label className="event-select">Filter events
            <select value={eventFilter} onChange={e => setEventFilter(e.target.value as typeof eventFilter)}>
              <option value="ALL">All events</option><option value="THRESHOLD_BREACH">Threshold breaches</option><option value="ML_ANOMALY">ML anomalies</option>
            </select>
          </label>
          <div className="event-list">
            {visibleEvents.map(e => <article className="event-item" key={e.id}>
              <span className={`event-icon ${e.category === 'THRESHOLD_BREACH' ? 'warning' : ''}`}>
                {e.category === 'THRESHOLD_BREACH' ? <AlertTriangle size={15} /> : e.category === 'INFO' ? <CheckCircle2 size={15} /> : <Activity size={15} />}
              </span>
              <div><div className="event-meta">{e.badge} · {e.nodeId} <span>{e.time}</span></div><p>{e.message}</p></div>
            </article>)}
            {!visibleEvents.length && <p className="empty-state">No events match this filter.</p>}
          </div>
        </section>
      </div>
      <section className="readings-section">
        <div className="section-heading"><div><span className="eyebrow">Sensor telemetry</span><h2>Latest readings</h2></div><span className="section-note">Select a reading for details</span></div>
        <div className="reading-grid">
          {readings.map(r => <button key={r.label} className="reading-card surface" onClick={e => { previousFocus.current = e.currentTarget; setSelected(r); }}>
            <span className="reading-label">{r.group === 'Air' ? <Wind size={15} /> : <Droplets size={15} />}{r.label}</span>
            <span className="reading-value">{r.value.toFixed(r.label === 'pH' ? 2 : 1)} <small>{r.unit}</small></span>
            <span className="reading-name">{r.name}</span>
          </button>)}
        </div>
      </section>
      <button className="network-link surface" onClick={() => onNavigate('map')}>
        <span className="network-icon"><Radio size={19} /></span>
        <span><strong>Sensor network</strong><small>{online} of {nodes.length} nodes online</small></span>
        <ArrowDownRight size={18} />
      </button>
      <AnimatePresence>
        {selected && <motion.div className="dialog-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSelected(null)}>
          <motion.div role="dialog" aria-modal="true" aria-labelledby="reading-dialog-title" className="reading-dialog surface"
            initial={{ y: 14, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 10, opacity: 0 }} onClick={e => e.stopPropagation()}>
            <button ref={closeRef} className="icon-button dialog-close" onClick={() => setSelected(null)} aria-label="Close reading details"><X size={18} /></button>
            <span className="eyebrow">{selected.group} telemetry</span><h2 id="reading-dialog-title">{selected.name}</h2>
            <div className="dialog-reading"><Gauge size={20} /> {selected.value} <small>{selected.unit}</small></div>
            <p>Current aggregated reading for the selected monitoring zone.</p>
            <div className="diagnostic-chart"><AreaChartFallback values={selectedHistory} color="#239879" /></div>
            <dl className="diagnostic-specs">
              <div><dt>Reference range</dt><dd>{specs[selected.label].limit}</dd></div>
              <div><dt>Sensor hardware</dt><dd>{specs[selected.label].hardware}</dd></div>
            </dl>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}

function AreaChartFallback({ values, color }: { values: { v: number }[]; color: string }) {
  const id = 'spark-' + useId().replace(/:/g, '');
  const min = Math.min(...values.map(v => v.v)) - 2;
  const max = Math.max(...values.map(v => v.v)) + 2;
  const points = values.map((v, i) => `${i / Math.max(1, values.length - 1) * 180},${56 - (v.v - min) / (max - min) * 48}`);
  return <svg viewBox="0 0 180 64" width="100%" height="100%" preserveAspectRatio="none">
    <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".28" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
    <path d={`M0,64 L${points.join(' L')} L180,64 Z`} fill={`url(#${id})`} />
    <polyline points={points.join(' ')} fill="none" stroke={color} strokeWidth="2.5" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
