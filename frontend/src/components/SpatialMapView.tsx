import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BatteryCharging,
  CheckCircle2,
  Globe2,
  Loader2,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  Signal,
  Sliders,
} from 'lucide-react';
import { SensorNode, SEVERITY_PALETTE } from '../utils/environmentalMath';
import { InteractiveGlobeMap } from './InteractiveGlobeMap';

interface SpatialMapViewProps {
  nodes: SensorNode[];
  dark: boolean;
}

export const SpatialMapView: React.FC<SpatialMapViewProps> = ({ nodes, dark }) => {
  const [mapMode, setMapMode] = useState<'GLOBE' | 'MESH'>('GLOBE');
  const [selectedId, setSelectedId] = useState<string>(nodes[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [layer, setLayer] = useState<'ALL' | 'AIR' | 'WATER'>('ALL');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [calibratingIds, setCalibratingIds] = useState<Record<string, 'IDLE' | 'LOADING' | 'DONE'>>({});

  const cardBg = dark ? 'bg-[#090c12] border-[#1d2533]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const secondaryText = dark ? 'text-slate-300' : 'text-slate-700';
  const dividerClass = dark ? 'divide-slate-800/60' : 'divide-slate-200';
  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70';

  const getNodeColor = (node: SensorNode) => {
    if (node.zone === 'ZONE_01') return SEVERITY_PALETTE.POOR.color;
    if (node.zone === 'ZONE_04') return SEVERITY_PALETTE.MODERATE.color;
    if (node.zone === 'ZONE_02') return SEVERITY_PALETTE.MODERATE.color;
    return SEVERITY_PALETTE.GOOD.color;
  };

  const visibleNodes = useMemo(
    () =>
      nodes.filter((n) => {
        if (layer === 'AIR' && n.type === 'WATER') return false;
        if (layer === 'WATER' && n.type === 'AIR') return false;
        return true;
      }),
    [nodes, layer]
  );

  const tableNodes = useMemo(
    () =>
      visibleNodes.filter(
        (n) =>
          n.id.toLowerCase().includes(query.toLowerCase()) ||
          n.name.toLowerCase().includes(query.toLowerCase()) ||
          n.zoneLabel.toLowerCase().includes(query.toLowerCase())
      ),
    [visibleNodes, query]
  );

  const selectedNode = nodes.find((n) => n.id === selectedId) ?? nodes[0];

  const handleCalibrate = (id: string) => {
    setCalibratingIds((prev) => ({ ...prev, [id]: 'LOADING' }));
    setTimeout(() => {
      setCalibratingIds((prev) => ({ ...prev, [id]: 'DONE' }));
      setTimeout(() => {
        setCalibratingIds((prev) => ({ ...prev, [id]: 'IDLE' }));
      }, 2600);
    }, 1100);
  };

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-balance">
            {mapMode === 'GLOBE'
              ? 'Interactive Global Telemetry Globe'
              : 'Spatial Node Network & Fleet Diagnostics'}
          </h2>
          <p className={`text-xs ${mutedText}`}>
            {mapMode === 'GLOBE'
              ? 'Roll your cursor over any region or ocean to inspect simulated air & water quality baselines'
              : 'Interactive city telemetry mesh across 12 LoRaWAN / MQTT-TLS sensor nodes'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Map Mode Switcher */}
          <div
            role="group"
            aria-label="Map view mode"
            className={`flex items-center gap-1 rounded-lg border p-1 ${
              dark ? 'border-[#1d2533] bg-[#090c12]' : 'border-slate-200 bg-white'
            }`}
          >
            <button
              onClick={() => setMapMode('GLOBE')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${focusRing} ${
                mapMode === 'GLOBE'
                  ? dark
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-emerald-50 text-emerald-700'
                  : dark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
              Global Globe
            </button>
            <button
              onClick={() => setMapMode('MESH')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${focusRing} ${
                mapMode === 'MESH'
                  ? dark
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-emerald-50 text-emerald-700'
                  : dark
                    ? 'text-slate-400 hover:text-slate-200'
                    : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
              City Mesh
            </button>
          </div>

          {/* Layer Segmented Control with shared pill */}
          {mapMode === 'MESH' && (
            <div
              role="group"
              aria-label="Sensor layer filter"
              className={`flex items-center gap-1 rounded-lg border p-1 ${
                dark ? 'border-[#1d2533] bg-[#090c12]' : 'border-slate-200 bg-white'
              }`}
            >
              {(['ALL', 'AIR', 'WATER'] as const).map((l) => {
                const active = layer === l;
                return (
                  <button
                    key={l}
                    onClick={() => setLayer(l)}
                    className={`relative rounded-md px-3 py-1 font-mono text-[11px] font-medium transition-colors ${focusRing} ${
                      active
                        ? dark
                          ? 'text-emerald-400'
                          : 'text-emerald-700'
                        : dark
                          ? 'text-slate-400 hover:text-slate-200'
                          : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="map-layer-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className={`absolute inset-0 rounded-md ${
                          dark ? 'bg-emerald-500/20' : 'bg-emerald-50'
                        }`}
                      />
                    )}
                    <span className="relative z-10">{l}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {mapMode === 'GLOBE' ? (
        <InteractiveGlobeMap variant="workspace" dark={dark} />
      ) : (
        /* Stylized Interactive Geo-Grid Map */
        <div className={`relative overflow-hidden rounded-2xl border ${cardBg}`}>
        <div className="relative h-[400px] w-full overflow-hidden">
          <motion.div
            animate={{ scale: zoom, x: pan.x, y: pan.y }}
            transition={{ type: 'spring', stiffness: 260, damping: 28 }}
            drag={zoom > 1}
            dragConstraints={{ left: -140, right: 140, top: -90, bottom: 90 }}
            onDragEnd={(_, info) =>
              setPan((p) => ({ x: p.x + info.offset.x * 0.4, y: p.y + info.offset.y * 0.4 }))
            }
            className={`relative h-full w-full ${zoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''}`}
          >
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
              <defs>
                <pattern id="grid" width="10" height="10" patternUnits="userSpaceOnUse">
                  <path
                    d="M 10 0 L 0 0 0 10"
                    fill="none"
                    stroke={dark ? '#1E293B' : '#E2E8F0'}
                    strokeWidth="0.25"
                  />
                </pattern>
              </defs>
              <rect width="100" height="100" fill={dark ? '#040609' : '#F8FAFC'} />
              <rect width="100" height="100" fill="url(#grid)" />

              {/* Stylized water bodies */}
              <ellipse
                cx="73"
                cy="54"
                rx="14"
                ry="8"
                fill="#0EA5E9"
                fillOpacity={dark ? '0.16' : '0.18'}
                stroke="#0EA5E9"
                strokeOpacity="0.4"
                strokeWidth="0.3"
              />
              <ellipse
                cx="64"
                cy="34"
                rx="6"
                ry="3.5"
                fill="#0EA5E9"
                fillOpacity={dark ? '0.16' : '0.18'}
                stroke="#0EA5E9"
                strokeOpacity="0.4"
                strokeWidth="0.3"
              />

              {/* Stylized road arteries */}
              <path
                d="M 10 22 Q 40 35 60 60 T 90 82"
                fill="none"
                stroke={dark ? '#334155' : '#CBD5E1'}
                strokeWidth="0.7"
                strokeDasharray="1.5 1"
              />
              <path
                d="M 18 75 Q 45 55 85 28"
                fill="none"
                stroke={dark ? '#334155' : '#CBD5E1'}
                strokeWidth="0.6"
              />

              {/* Zone labels */}
              <text x="16" y="15" fill="#64748B" fontSize="2.6" fontFamily="IBM Plex Mono">
                ZONE 01 · PEENYA
              </text>
              <text x="61" y="45" fill="#0EA5E9" fontSize="2.6" fontFamily="IBM Plex Mono">
                ZONE 02 · BELLANDUR BASIN
              </text>
              <text x="48" y="92" fill="#10B981" fontSize="2.6" fontFamily="IBM Plex Mono">
                ZONE 03 · ELECTRONIC CITY
              </text>
              <text x="32" y="51" fill="#F59E0B" fontSize="2.6" fontFamily="IBM Plex Mono">
                ZONE 04 · SILK BOARD
              </text>
            </svg>

            {/* Pulsing node pins */}
            {visibleNodes.map((node) => {
              const color = getNodeColor(node);
              const active = selectedNode?.id === node.id;
              return (
                <button
                  key={node.id}
                  onClick={() => setSelectedId(node.id)}
                  aria-label={`Select node ${node.id}: ${node.name}`}
                  className={`group absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${focusRing}`}
                  style={{ left: `${node.mapPos.x}%`, top: `${node.mapPos.y}%` }}
                >
                  <span
                    className="animate-pulse-ring absolute inset-0 rounded-full"
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className={`relative flex h-4 w-4 items-center justify-center rounded-full border-2 transition-transform ${
                      active
                        ? dark
                          ? 'scale-125 border-white'
                          : 'scale-125 border-slate-900'
                        : dark
                          ? 'border-slate-950 group-hover:scale-110'
                          : 'border-white group-hover:scale-110'
                    }`}
                    style={{ backgroundColor: color }}
                  />
                  <span
                    className={`absolute left-1/2 top-5 -translate-x-1/2 whitespace-nowrap rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      active
                        ? 'bg-slate-900 text-white ring-1 ring-emerald-500/60'
                        : dark
                          ? 'bg-slate-950/85 text-slate-300'
                          : 'bg-white/90 text-slate-700 shadow-sm ring-1 ring-slate-200'
                    }`}
                  >
                    {node.id}
                  </span>
                </button>
              );
            })}
          </motion.div>

          {/* Map Zoom Controls */}
          <div
            className={`absolute bottom-4 left-4 flex items-center gap-1 rounded-xl border p-1 shadow-md backdrop-blur-md ${
              dark ? 'border-[#1d2533] bg-[#090c12]/90' : 'border-slate-200 bg-white/90'
            }`}
          >
            <button
              onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.3).toFixed(1))))}
              aria-label="Zoom in map"
              className={`rounded-lg p-1.5 transition-colors ${focusRing} ${
                dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(1, Number((z - 0.3).toFixed(1))))}
              aria-label="Zoom out map"
              className={`rounded-lg p-1.5 transition-colors ${focusRing} ${
                dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              onClick={handleResetView}
              aria-label="Reset map view"
              className={`rounded-lg p-1.5 transition-colors ${focusRing} ${
                dark ? 'text-slate-300 hover:bg-slate-800' : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className={`px-1.5 font-mono text-[10px] tabular-nums ${mutedText}`}>
              {Math.round(zoom * 100)}%
            </span>
          </div>

          {/* Floating Selected Node Telemetry Card */}
          <AnimatePresence mode="wait">
            {selectedNode && (
              <motion.div
                key={selectedNode.id}
                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.98 }}
                transition={{ duration: 0.18 }}
                className={`absolute right-4 top-4 w-64 rounded-xl border p-4 shadow-xl backdrop-blur-md ${
                  dark ? 'border-[#1d2533] bg-[#090c12]/90' : 'border-slate-200 bg-white/95'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-emerald-500">
                      {selectedNode.type} NODE · {selectedNode.protocol}
                    </span>
                    <h4 className="mt-0.5 truncate text-sm font-bold">
                      {selectedNode.id}: {selectedNode.name}
                    </h4>
                  </div>
                  <MapPin className={`h-4 w-4 shrink-0 ${mutedText}`} aria-hidden="true" />
                </div>

                <div className="mt-3 space-y-1.5 font-mono text-[11px] tabular-nums">
                  <div className="flex justify-between">
                    <span className={mutedText}>GPS</span>
                    <span>
                      {selectedNode.coordinates.lat.toFixed(4)},{' '}
                      {selectedNode.coordinates.lng.toFixed(4)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Battery / Solar</span>
                    <span className="inline-flex items-center gap-1 text-emerald-500">
                      <BatteryCharging className="h-3.5 w-3.5" aria-hidden="true" />
                      {selectedNode.batteryPercent}% · {selectedNode.solarVoltage}V
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Signal (RSSI)</span>
                    <span className="inline-flex items-center gap-1">
                      <Signal className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
                      {selectedNode.rssiDbm} dBm
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={mutedText}>Kalman Filter</span>
                    <span className="text-emerald-500">
                      {selectedNode.kalmanNoiseReductionPct}%
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      )}

      {/* Hardware Fleet Diagnostics Table */}
      <div className={`rounded-2xl border p-5 ${cardBg}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold">IoT Hardware Fleet Diagnostics</h3>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500"
              aria-hidden="true"
            />
            <label htmlFor="node-search" className="sr-only">
              Search node ID or zone
            </label>
            <input
              id="node-search"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search node ID or zone…"
              autoComplete="off"
              className={`rounded-lg border py-1.5 pl-8 pr-3 text-xs transition-colors ${focusRing} ${
                dark
                  ? 'border-[#1d2533] bg-[#040609] text-slate-100 placeholder:text-slate-500'
                  : 'border-slate-300 bg-slate-50 text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr
                className={`border-b font-mono uppercase tracking-wider ${mutedText} ${
                  dark ? 'border-[#1d2533]' : 'border-slate-200'
                }`}
              >
                <th className="py-2.5 pr-4">Node</th>
                <th className="py-2.5 pr-4">Hardware Stack</th>
                <th className="py-2.5 pr-4">Zone</th>
                <th className="py-2.5 pr-4">Batt / Solar</th>
                <th className="py-2.5 pr-4">RSSI</th>
                <th className="py-2.5 pr-4">Noise Red.</th>
                <th className="py-2.5 pr-4">Status</th>
                <th className="py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className={`divide-y font-mono tabular-nums ${dividerClass}`}>
              {tableNodes.length === 0 ? (
                <tr>
                  <td colSpan={8} className={`py-8 text-center font-sans ${mutedText}`}>
                    No matching nodes found for &ldquo;{query}&rdquo;.
                  </td>
                </tr>
              ) : (
                tableNodes.map((n) => {
                  const cState = calibratingIds[n.id] ?? 'IDLE';
                  return (
                    <tr
                      key={n.id}
                      onClick={() => setSelectedId(n.id)}
                      className={`cursor-pointer transition-colors ${
                        dark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-3 pr-4 font-bold text-emerald-500">{n.id}</td>
                      <td className={`py-3 pr-4 font-sans ${secondaryText}`}>{n.hardwareStack}</td>
                      <td className={`py-3 pr-4 font-sans ${mutedText}`}>{n.zoneLabel}</td>
                      <td className="py-3 pr-4">
                        {n.batteryPercent}% <span className={mutedText}>({n.solarVoltage}V)</span>
                      </td>
                      <td className="py-3 pr-4">{n.rssiDbm} dBm</td>
                      <td className="py-3 pr-4 text-emerald-500">{n.kalmanNoiseReductionPct}%</td>
                      <td className="py-3 pr-4">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            n.status === 'ONLINE'
                              ? dark
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-emerald-50 text-emerald-700'
                              : dark
                                ? 'bg-amber-500/15 text-amber-400'
                                : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {n.status}
                        </span>
                      </td>
                      <td className="py-3 text-right" onClick={(e) => e.stopPropagation()}>
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleCalibrate(n.id)}
                          disabled={cState === 'LOADING'}
                          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-sans text-[11px] font-medium transition-colors ${focusRing} ${
                            cState === 'DONE'
                              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-500'
                              : dark
                                ? 'border-[#1d2533] bg-[#040609] hover:border-emerald-500/50'
                                : 'border-slate-300 bg-slate-50 hover:border-emerald-500'
                          }`}
                        >
                          {cState === 'LOADING' ? (
                            <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                          ) : cState === 'DONE' ? (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <Sliders className="h-3 w-3" aria-hidden="true" />
                          )}
                          {cState === 'LOADING'
                            ? 'Calibrating…'
                            : cState === 'DONE'
                              ? 'Synced'
                              : 'Calibrate'}
                        </motion.button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

