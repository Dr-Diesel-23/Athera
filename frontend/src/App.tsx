import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Activity, BrainCircuit, ChevronDown, ChevronRight, Download, Droplets, LayoutDashboard, MapPin, Menu, Moon, Radio, RefreshCw, Sun, Wind, X } from 'lucide-react';
import { ZONES, calculateAQI, calculateWQI, type ZoneId } from './utils/environmentalMath';
import { INITIAL_EVENTS, SENSOR_NODES, ZONE_BASELINES, generateLiveSnapshot, generateTimeSeries } from './data/mockData';
import { OverviewDashboard } from './components/OverviewDashboard';
import { DeepDiveView } from './components/DeepDiveView';
import { SpatialMapView } from './components/SpatialMapView';
import { SimulatorView } from './components/SimulatorView';
import { BenchmarksView } from './components/BenchmarksView';
import { MotionStage } from './components/MotionStage';
import { Link } from 'react-router-dom';
import { HoldConfirm, PillGroup } from './site/MotionControls';
import { fetchLiveStations, fetchRecordedTelemetry, mapStationsToSnapshot } from './api/aetheraApi';

type View = 'overview' | 'air' | 'water' | 'map' | 'simulator' | 'benchmarks';
type Horizon = '1H' | '24H' | '7D' | '30D';
const views = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, description: 'A citywide view of environmental conditions and sensor activity.' },
  { id: 'air', label: 'Air quality', icon: Wind, description: 'Explore pollutant concentrations and air quality compliance.' },
  { id: 'water', label: 'Water quality', icon: Droplets, description: 'Inspect water parameters and quality index contributions.' },
  { id: 'map', label: 'Sensor network', icon: MapPin, description: 'Explore monitoring nodes and their hardware diagnostics.' },
  { id: 'simulator', label: 'Forecast studio', icon: BrainCircuit, description: 'Adjust environmental inputs and explore simulated outcomes.' },
  { id: 'benchmarks', label: 'Benchmarks', icon: Activity, description: 'Review forecast model performance and validation results.' },
] as const;

export default function WorkspaceApp() {
  const [dark, setDark] = useState(false);
  const [view, setView] = useState<View>('overview');
  const [zone, setZone] = useState<ZoneId>('ALL');
  const [horizon, setHorizon] = useState<Horizon>('24H');
  const [live, setLive] = useState(true);
  const [countdown, setCountdown] = useState(3);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [snapshot, setSnapshot] = useState(() => generateLiveSnapshot(ZONE_BASELINES.ALL));
  const [liveUsAqi, setLiveUsAqi] = useState<number | null>(null);
  const [series, setSeries] = useState(() => generateTimeSeries('ALL', '24H'));
  const current = views.find(v => v.id === view)!;
  const aqi = useMemo(() => {
    const base = calculateAQI(snapshot.air);
    if (liveUsAqi === null) return base;
    const rounded = Math.round(liveUsAqi);
    return { ...base, aqi: rounded };
  }, [snapshot.air, liveUsAqi]);
  const wqi = useMemo(() => calculateWQI(snapshot.water), [snapshot.water]);
  const nodes = useMemo(() => SENSOR_NODES.filter(n => zone === 'ALL' || n.zone === zone), [zone]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    return () => { document.documentElement.classList.remove('dark'); document.documentElement.style.colorScheme = 'light'; };
  }, [dark]);
  useEffect(() => {
    setSnapshot(generateLiveSnapshot(ZONE_BASELINES[zone]));
    setSeries(generateTimeSeries(zone, horizon));
    setCountdown(3);
  }, [zone, horizon]);
  useEffect(() => {
    if (!live) return;
    const timer = window.setInterval(() => setCountdown(n => n <= 1 ? 3 : n - 1), 1000);
    return () => window.clearInterval(timer);
  }, [live]);
  useEffect(() => {
    if (!live || countdown !== 3) return;
    let cancelled = false;
    fetchLiveStations()
      .then(stations => {
        if (cancelled) return;
        const firstAir = stations.find(s => s.liveAir)?.liveAir;
        if (firstAir?.usAqi !== undefined) setLiveUsAqi(firstAir.usAqi);
        setSnapshot(prev => mapStationsToSnapshot(stations, zone, prev.air, prev.water));
      })
      .catch(() => {
        if (!cancelled) setSnapshot(generateLiveSnapshot(ZONE_BASELINES[zone]));
      });

    fetchRecordedTelemetry(24)
      .then(rows => {
        if (cancelled || rows.length === 0) return;
        setSeries(rows.slice().reverse().map((r, idx) => ({
          label: new Date(r.recordedAtUtc).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) || `T-${rows.length - idx}`,
          timestamp: r.recordedAtUtc,
          isForecast: false,
          isAnomalyFiltered: false,
          computedAqi: Math.round(r.usAqi ?? 0),
          computedWqi: Math.round(r.dissolvedOxygen ? Math.min(100, r.dissolvedOxygen * 12) : 68),
          air: { pm25: r.pm25 ?? 0, pm10: r.pm10 ?? 0, no2: r.no2 ?? 0, so2: r.so2 ?? 0, co: 1.0, o3: r.o3 ?? 0, tempC: 26, humidity: 58 },
          water: { ph: r.ph ?? 7.2, tds: 320, turbidity: r.turbidity ?? 3.5, dissolvedOxygen: r.dissolvedOxygen ?? 6.5, conductivity: 260, waterTempC: 24 },
        })));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [countdown, live, zone]);
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
      if (e.altKey || e.ctrlKey || e.metaKey || e.target instanceof HTMLElement &&
        (e.target.matches('input, select, textarea, [contenteditable]') || !!e.target.closest('[role="dialog"]'))) return;
      const item = views[Number(e.key) - 1];
      if (/^[1-6]$/.test(e.key) && item) { setView(item.id); setMenuOpen(false); }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  const navigate = (next: View) => { setView(next); setMenuOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); };
  const refresh = () => {
    setSnapshot(generateLiveSnapshot(ZONE_BASELINES[zone]));
    setSeries(generateTimeSeries(zone, horizon));
    setCountdown(3);
    setToast('Telemetry refreshed');
  };
  const exportCsv = () => {
    const rows = [
      ['Timestamp', 'Label', 'AQI', 'WQI', 'PM2.5', 'PM10', 'NO2', 'pH', 'TDS', 'Turbidity', 'DO'],
      ...series.map(r => [r.timestamp, r.label, r.computedAqi, r.computedWqi, r.air.pm25, r.air.pm10, r.air.no2, r.water.ph, r.water.tds, r.water.turbidity, r.water.dissolvedOxygen]),
    ];
    const blob = new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'athera-' + zone.toLowerCase() + '-' + horizon.toLowerCase() + '.csv'; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setToast('Audit report exported');
  };
  return <MotionConfig reducedMotion="user">
    <div className="workspace">
      {menuOpen && <button className="nav-scrim" aria-label="Close navigation" onClick={() => setMenuOpen(false)} />}
      <aside className={'workspace-nav ' + (menuOpen ? 'open' : '')}>
        <div className="brand">
          <span className="brand-mark"><svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M3 17h6l3-9 6 16 4-11 2 4h5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          <span><strong>Athera</strong><small>Monitoring platform</small></span>
          <button className="mobile-close icon-button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={18} /></button>
        </div>
        <div className="nav-label">Workspace</div>
        <nav aria-label="Workspace navigation">
          {views.map((v, i) => <button key={v.id} className={'nav-item ' + (view === v.id ? 'active' : '')}
            aria-current={view === v.id ? 'page' : undefined} onClick={() => navigate(v.id)}>
            <v.icon size={19} strokeWidth={1.8} aria-hidden="true" /><span>{v.label}</span><kbd aria-hidden="true">{i + 1}</kbd>
          </button>)}
        </nav>
        <div className="nav-bottom">
          <div className="connection-icon"><Radio size={18} /></div>
          <div><strong>Demo workspace</strong><small>Simulated telemetry</small></div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="breadcrumbs">
            <button className="menu-button icon-button" aria-label="Open navigation" onClick={() => setMenuOpen(true)}><Menu size={20} /></button>
            <span className="crumb-parent">Workspace</span><ChevronRight size={14} /><strong>{current.label}</strong><span className="mobile-brand">Athera</span>
          </div>
          <div className="top-actions">
            <Link className="workspace-home squash" to="/">Site home</Link>
            <HoldConfirm label="Reset workspace" onConfirm={() => window.location.assign('/workspace')} />
            <button className="icon-button" onClick={() => setDark(d => !d)} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button className="primary-button" onClick={exportCsv}><Download size={16} /><span>Export report</span></button>
          </div>
        </header>
        <main className="workspace-content">
          <div className="page-heading">
            <div><div className="eyebrow"><span className="eyebrow-line" /> Environmental intelligence</div>
              <h1>{view === 'overview' ? 'Environmental overview' : current.label}</h1><p>{current.description}</p></div>
            <button className={'live-control ' + (live ? 'is-live' : '')} aria-pressed={live} onClick={() => setLive(l => !l)}>
              <i />{live ? 'Live · ' + countdown + 's' : 'Live paused'}
            </button>
          </div>
          <div className="filter-bar">
            <label className="zone-control"><MapPin size={16} /><span className="filter-caption">Zone</span>
              <select value={zone} onChange={e => setZone(e.target.value as ZoneId)} aria-label="Monitoring zone">
                {ZONES.map(z => <option key={z.id} value={z.id}>{z.shortName}</option>)}
              </select><ChevronDown size={14} />
            </label>
            <div className="filter-right">
              {(view === 'overview' || view === 'air' || view === 'water') &&
                <PillGroup label="Time horizon" value={horizon} options={['1H', '24H', '7D', '30D']} onChange={setHorizon} />}
              <button className="icon-button" aria-label="Refresh telemetry" onClick={refresh}><RefreshCw size={16} /></button>
            </div>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: .2 }}>
              <MotionStage>
                <div className={view === 'overview' ? undefined : 'legacy-view'}>
                {view === 'overview' && <OverviewDashboard aqi={aqi} wqi={wqi} air={snapshot.air} water={snapshot.water} series={series} events={INITIAL_EVENTS.filter(e => zone === 'ALL' || nodes.some(n => n.id === e.nodeId))} nodes={nodes} onNavigate={navigate} />}
                {(view === 'air' || view === 'water') && <DeepDiveView mode={view === 'air' ? 'AIR' : 'WATER'} aqi={aqi} wqi={wqi} air={snapshot.air} water={snapshot.water} series={series} dark={dark} />}
                {view === 'map' && <SpatialMapView nodes={nodes} dark={dark} />}
                {view === 'simulator' && <SimulatorView initialAir={snapshot.air} initialWater={snapshot.water} dark={dark} />}
                {view === 'benchmarks' && <BenchmarksView dark={dark} />}
                </div>
              </MotionStage>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
      <AnimatePresence>{toast && <motion.div role="status" className="workspace-toast" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{toast}</motion.div>}</AnimatePresence>
    </div>
  </MotionConfig>;
}

