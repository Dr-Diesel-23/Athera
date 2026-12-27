import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { geoContains, geoDistance, geoGraticule10, geoOrthographic, geoPath } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Feature, FeatureCollection, Geometry } from 'geojson';
import type { Topology } from 'topojson-specification';
import countriesAtlas from 'world-atlas/countries-110m.json';
import {
  Compass,
  Droplets,
  Globe2,
  MapPin,
  Minus,
  Pause,
  Pin,
  PinOff,
  Play,
  Plus,
  RotateCcw,
  Wind,
} from 'lucide-react';
import {
  GLOBE_HUBS,
  synthesizeEnvironment,
  type GlobeHub,
  type GlobePointReport,
} from '../data/globeData';
import { fetchLiveAtLocation } from '../api/aetheraApi';

interface CountryProperties {
  name?: string;
}

type CountryFeature = Feature<Geometry, CountryProperties>;
type LayerMode = 'COMBINED' | 'AIR' | 'WATER';

interface InteractiveGlobeMapProps {
  variant?: 'site' | 'workspace';
  dark?: boolean;
}

const FEATURED_HUB_IDS = ['blr', 'tyo', 'lon', 'nyc', 'mao', 'rek', 'cai', 'syd'] as const;

function formatCoords([lon, lat]: [number, number]): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(1)}°${latDir}, ${Math.abs(lon).toFixed(1)}°${lonDir}`;
}

export function InteractiveGlobeMap({ variant = 'site', dark = true }: InteractiveGlobeMapProps) {
  const isDarkSurface = variant === 'site' ? true : dark;

  const countries = useMemo<CountryFeature[]>(() => {
    const topo = countriesAtlas as unknown as Topology;
    const obj = topo.objects.countries;
    const collection = feature(topo, obj as Parameters<typeof feature>[1]) as unknown as FeatureCollection<
      Geometry,
      CountryProperties
    >;
    return collection.features;
  }, []);

  const graticule = useMemo(() => geoGraticule10(), []);

  // Precompute static illustrative AQI/WQI tint for each country centroid so country shading is fast & consistent
  const countrySamples = useMemo(() => {
    return countries.map((feat) => {
      const name = feat.properties?.name ?? 'Territory';
      const pathGen = geoPath();
      const centroid = pathGen.centroid(feat);
      const valid = Number.isFinite(centroid[0]) && Number.isFinite(centroid[1]);
      const coords: [number, number] = valid ? [centroid[0], centroid[1]] : [0, 0];
      const report = synthesizeEnvironment(coords[0], coords[1], name, null);
      return { feat, name, report };
    });
  }, [countries]);

  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [size, setSize] = useState({ width: 640, height: 480 });
  const [rotation, setRotation] = useState<[number, number, number]>([-77.6, -15, 0]);
  const [zoom, setZoom] = useState(1);
  const [autoSpin, setAutoSpin] = useState(true);
  const [layer, setLayer] = useState<LayerMode>('COMBINED');

  const [hoverInfo, setHoverInfo] = useState<{
    x: number;
    y: number;
    report: GlobePointReport;
  } | null>(null);
  const [pinnedReport, setPinnedReport] = useState<GlobePointReport | null>(() => {
    const blr = GLOBE_HUBS[0];
    return synthesizeEnvironment(blr.coords[0], blr.coords[1], blr.country, blr);
  });
  const [isPinned, setIsPinned] = useState(false);
  const [liveOverride, setLiveOverride] = useState<{ usAqi?: number; pm25?: number; o3?: number; no2?: number; doMgL?: number } | null>(null);

  useEffect(() => {
    if (!isPinned || !pinnedReport) return;
    const [lon, lat] = pinnedReport.coords;
    let cancelled = false;
    fetchLiveAtLocation(lat, lon)
      .then((res) => {
        if (!cancelled) {
          setLiveOverride({
            usAqi: res.liveAir?.usAqi,
            pm25: res.liveAir?.pm25,
            o3: res.liveAir?.o3,
            no2: res.liveAir?.no2,
            doMgL: res.liveWater?.dissolvedOxygen,
          });
        }
      })
      .catch(() => { if (!cancelled) setLiveOverride(null); });
    return () => { cancelled = true; };
  }, [isPinned, pinnedReport]);

  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    startRot: [number, number, number];
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    startRot: [-77.6, -15, 0],
  });

  const isHoveringGlobeRef = useRef(false);
  const targetRotationRef = useRef<[number, number, number] | null>(null);

  // Observe container dimensions
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Gentle auto-rotation & smooth camera jump animation
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;

      if (targetRotationRef.current) {
        const target = targetRotationRef.current;
        setRotation((prev) => {
          const dLon = ((target[0] - prev[0] + 540) % 360) - 180;
          const dLat = target[1] - prev[1];
          if (Math.abs(dLon) < 0.2 && Math.abs(dLat) < 0.2) {
            targetRotationRef.current = null;
            return target;
          }
          const ease = Math.min(1, dt * 0.008);
          return [prev[0] + dLon * ease, prev[1] + dLat * ease, 0];
        });
      } else if (autoSpin && !reduced && !dragRef.current.active && !isHoveringGlobeRef.current) {
        setRotation((prev) => [(prev[0] + dt * 0.009) % 360, prev[1], 0]);
      }

      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [autoSpin]);

  const baseRadius = useMemo(
    () => Math.max(110, Math.min(size.width, size.height) * 0.42) * zoom,
    [size.width, size.height, zoom]
  );

  const projection = useMemo(() => {
    return geoOrthographic()
      .translate([size.width / 2, size.height / 2])
      .scale(baseRadius)
      .rotate(rotation)
      .clipAngle(90);
  }, [size.width, size.height, baseRadius, rotation]);

  // Draw the globe onto HiDPI canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size.width * dpr;
    canvas.height = size.height * dpr;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size.width, size.height);

    const cx = size.width / 2;
    const cy = size.height / 2;
    const path = geoPath(projection, ctx);

    // Atmospheric outer glow
    const halo = ctx.createRadialGradient(cx, cy, baseRadius * 0.9, cx, cy, baseRadius * 1.18);
    halo.addColorStop(0, isDarkSurface ? 'rgba(117, 228, 172, 0.16)' : 'rgba(49, 136, 187, 0.16)');
    halo.addColorStop(1, 'rgba(16, 36, 60, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, baseRadius * 1.18, 0, Math.PI * 2);
    ctx.fill();

    // Ocean sphere shading
    const sphereGrad = ctx.createRadialGradient(
      cx - baseRadius * 0.32,
      cy - baseRadius * 0.32,
      baseRadius * 0.12,
      cx,
      cy,
      baseRadius
    );
    if (isDarkSurface) {
      sphereGrad.addColorStop(0, '#102c3a');
      sphereGrad.addColorStop(0.55, '#07141f');
      sphereGrad.addColorStop(1, '#02050a');
    } else {
      sphereGrad.addColorStop(0, '#dff1fa');
      sphereGrad.addColorStop(0.6, '#b8ddf0');
      sphereGrad.addColorStop(1, '#8ec3e0');
    }

    ctx.beginPath();
    path({ type: 'Sphere' });
    ctx.fillStyle = sphereGrad;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = isDarkSurface ? 'rgba(117, 228, 172, 0.34)' : 'rgba(21, 59, 50, 0.25)';
    ctx.stroke();

    // Clip interior details to sphere
    ctx.save();
    ctx.beginPath();
    path({ type: 'Sphere' });
    ctx.clip();

    // Graticule lines
    ctx.beginPath();
    path(graticule);
    ctx.strokeStyle = isDarkSurface ? 'rgba(156, 227, 188, 0.08)' : 'rgba(20, 36, 58, 0.09)';
    ctx.lineWidth = 0.7;
    ctx.stroke();

    const activeCountry = hoverInfo?.report.country ?? null;

    // Countries
    for (const sample of countrySamples) {
      const isHovered = activeCountry !== null && sample.name === activeCountry;
      ctx.beginPath();
      path(sample.feat);

      let fill = isDarkSurface ? '#1b3e47' : '#e6f0ec';
      if (layer === 'AIR') {
        fill = isHovered ? sample.report.aqi.color : isDarkSurface ? '#1f4448' : '#ddece7';
      } else if (layer === 'WATER') {
        fill = isHovered ? sample.report.wqi.color : isDarkSurface ? '#1a3c4d' : '#dcebf2';
      }

      if (isHovered) {
        ctx.fillStyle =
          layer === 'COMBINED'
            ? isDarkSurface
              ? 'rgba(117, 228, 172, 0.42)'
              : 'rgba(24, 118, 93, 0.34)'
            : `${fill}aa`;
      } else {
        ctx.fillStyle = fill;
      }
      ctx.fill();

      ctx.lineWidth = isHovered ? 1.4 : 0.65;
      ctx.strokeStyle = isHovered
        ? isDarkSurface
          ? '#a4f1c8'
          : '#153b32'
        : isDarkSurface
          ? 'rgba(164, 241, 200, 0.22)'
          : 'rgba(21, 59, 50, 0.24)';
      ctx.stroke();
    }

    // Monitoring Hub Markers (only visible hemisphere)
    const centerGeo = projection.invert?.([cx, cy]);
    for (const hub of GLOBE_HUBS) {
      if (centerGeo && geoDistance(hub.coords, centerGeo) > Math.PI / 2 - 0.04) {
        continue;
      }
      const pt = projection(hub.coords);
      if (!pt) continue;

      const env = synthesizeEnvironment(hub.coords[0], hub.coords[1], hub.country, hub);
      const markerColor =
        layer === 'WATER' ? env.wqi.color : env.aqi.color;
      const isSelected =
        hoverInfo?.report.matchedHub?.id === hub.id ||
        (!hoverInfo && pinnedReport?.matchedHub?.id === hub.id);

      // Soft outer halo
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], isSelected ? 8.5 : 5, 0, Math.PI * 2);
      ctx.fillStyle = `${markerColor}38`;
      ctx.fill();

      // Core dot
      ctx.beginPath();
      ctx.arc(pt[0], pt[1], isSelected ? 4.2 : 2.6, 0, Math.PI * 2);
      ctx.fillStyle = markerColor;
      ctx.fill();
      ctx.lineWidth = 1.2;
      ctx.strokeStyle = isDarkSurface ? '#0b1929' : '#ffffff';
      ctx.stroke();

      if (isSelected || zoom >= 1.45) {
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.fillStyle = isDarkSurface ? '#e6f5ee' : '#14243a';
        ctx.fillText(hub.city, pt[0] + 7, pt[1] + 3);
      }
    }

    // Cursor targeting reticle on globe surface
    if (hoverInfo) {
      const targetPt = projection(hoverInfo.report.coords);
      if (targetPt) {
        ctx.beginPath();
        ctx.arc(targetPt[0], targetPt[1], 11, 0, Math.PI * 2);
        ctx.strokeStyle = isDarkSurface ? '#75e4ac' : '#153b32';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(targetPt[0], targetPt[1], 3, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
    }

    ctx.restore();
    ctx.restore();
  }, [size, baseRadius, projection, graticule, countrySamples, hoverInfo, pinnedReport, layer, zoom, isDarkSurface]);

  const inspectCanvasPoint = useCallback(
    (clientX: number, clientY: number): { x: number; y: number; report: GlobePointReport } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const dx = x - size.width / 2;
      const dy = y - size.height / 2;
      if (dx * dx + dy * dy > baseRadius * baseRadius) {
        return null;
      }

      const coords = projection.invert?.([x, y]);
      if (!coords || !Number.isFinite(coords[0]) || !Number.isFinite(coords[1])) {
        return null;
      }

      const [lon, lat] = coords;

      // Check nearest named city/basin hub first
      let closestHub: GlobeHub | null = null;
      let minDist = Infinity;
      const snapThresholdRad = (4.8 / zoom) * (Math.PI / 180);
      for (const hub of GLOBE_HUBS) {
        const d = geoDistance([lon, lat], hub.coords);
        if (d < snapThresholdRad && d < minDist) {
          minDist = d;
          closestHub = hub;
        }
      }

      // Check country polygon containment
      let countryName: string | null = closestHub?.country ?? null;
      if (!countryName) {
        for (const sample of countrySamples) {
          if (geoContains(sample.feat, [lon, lat])) {
            countryName = sample.name;
            break;
          }
        }
      }

      const report = synthesizeEnvironment(lon, lat, countryName, closestHub);
      return { x, y, report };
    },
    [size.width, size.height, baseRadius, projection, zoom, countrySamples]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    targetRotationRef.current = null;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      startRot: rotation,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        dragRef.current.moved = true;
      }
      const sensitivity = 0.28 / zoom;
      const nextLon = dragRef.current.startRot[0] + dx * sensitivity;
      const nextLat = Math.max(-80, Math.min(80, dragRef.current.startRot[1] - dy * sensitivity));
      setRotation([nextLon, nextLat, 0]);
      setHoverInfo(null);
      return;
    }

    const hit = inspectCanvasPoint(e.clientX, e.clientY);
    isHoveringGlobeRef.current = hit !== null;
    setHoverInfo(hit);
    if (hit && !isPinned) {
      setPinnedReport(hit.report);
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const wasClick = dragRef.current.active && !dragRef.current.moved;
    dragRef.current.active = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (wasClick) {
      const hit = inspectCanvasPoint(e.clientX, e.clientY);
      if (hit) {
        setPinnedReport(hit.report);
        setIsPinned(true);
      }
    }
  };

  const handlePointerLeave = () => {
    isHoveringGlobeRef.current = false;
    dragRef.current.active = false;
    setHoverInfo(null);
  };

  const jumpToHub = (hub: GlobeHub) => {
    targetRotationRef.current = [-hub.coords[0], -hub.coords[1], 0];
    setAutoSpin(false);
    const report = synthesizeEnvironment(hub.coords[0], hub.coords[1], hub.country, hub);
    setPinnedReport(report);
    setIsPinned(true);
  };

  const resetGlobe = () => {
    targetRotationRef.current = [-77.6, -15, 0];
    setZoom(1);
    setIsPinned(false);
    setAutoSpin(true);
  };

  const activeReport = (!isPinned && hoverInfo ? hoverInfo.report : pinnedReport) ?? hoverInfo?.report;

  // Compute safe tooltip coordinates so floating card stays inside canvas area
  const tooltipStyle = useMemo(() => {
    if (!hoverInfo) return undefined;
    const cardW = 248;
    const cardH = 148;
    const flipX = hoverInfo.x + cardW + 24 > size.width;
    const flipY = hoverInfo.y + cardH + 24 > size.height;
    return {
      left: flipX ? Math.max(10, hoverInfo.x - cardW - 14) : hoverInfo.x + 16,
      top: flipY ? Math.max(10, hoverInfo.y - cardH - 14) : Math.max(10, hoverInfo.y - 18),
    };
  }, [hoverInfo, size.width, size.height]);

  return (
    <div className={`globe-shell ${isDarkSurface ? 'globe-dark' : 'globe-light'}`}>
      <div className="globe-stage-wrap">
        <div ref={containerRef} className="globe-canvas-stage">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerLeave}
            aria-label="Interactive 3D Earth globe showing simulated air and water quality on hover"
            className="globe-canvas"
          />

          {/* Top overlay controls: Layer filter + simulated notice */}
          <div className="globe-overlay-top">
            <div className="globe-layer-pills" role="group" aria-label="Globe telemetry layer">
              {(
                [
                  { id: 'COMBINED', label: 'Combined' },
                  { id: 'AIR', label: 'Air (AQI)' },
                  { id: 'WATER', label: 'Water (WQI)' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={layer === item.id}
                  onClick={() => setLayer(item.id)}
                  className={layer === item.id ? 'active' : ''}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <span className="globe-sim-badge">Simulated baseline · Roll cursor to inspect</span>
          </div>

          {/* Bottom-left zoom & spin controls */}
          <div className="globe-controls">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))))}
              aria-label="Zoom in globe"
            >
              <Plus size={15} />
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.25).toFixed(2))))}
              aria-label="Zoom out globe"
            >
              <Minus size={15} />
            </button>
            <button
              type="button"
              onClick={() => setAutoSpin((s) => !s)}
              aria-label={autoSpin ? 'Pause globe rotation' : 'Resume globe rotation'}
            >
              {autoSpin ? <Pause size={14} /> : <Play size={14} />}
            </button>
            <button type="button" onClick={resetGlobe} aria-label="Reset globe view">
              <RotateCcw size={14} />
            </button>
            <span className="globe-zoom-readout">{Math.round(zoom * 100)}%</span>
          </div>

          {/* Floating cursor hover tooltip */}
          {hoverInfo && tooltipStyle && (
            <div className="globe-tooltip" style={tooltipStyle} role="status" aria-live="polite">
              <div className="globe-tooltip-head">
                <div>
                  <strong>{hoverInfo.report.placeName}</strong>
                  <span>{hoverInfo.report.subtitle}</span>
                </div>
                <small>{formatCoords(hoverInfo.report.coords)}</small>
              </div>
              <div className="globe-tooltip-metrics">
                <div className="globe-metric-pill">
                  <span className="metric-kicker">
                    <Wind size={12} /> Air quality
                  </span>
                  <div className="metric-row">
                    <strong>AQI {hoverInfo.report.aqi.aqi}</strong>
                    <i style={{ backgroundColor: hoverInfo.report.aqi.color }} />
                  </div>
                  <small>
                    {hoverInfo.report.aqi.label} · PM2.5 {hoverInfo.report.air.pm25} µg/m³
                  </small>
                </div>
                <div className="globe-metric-pill">
                  <span className="metric-kicker">
                    <Droplets size={12} /> Water quality
                  </span>
                  <div className="metric-row">
                    <strong>WQI {hoverInfo.report.wqi.wqi}</strong>
                    <i style={{ backgroundColor: hoverInfo.report.wqi.color }} />
                  </div>
                  <small>
                    pH {hoverInfo.report.water.ph} · DO {hoverInfo.report.water.dissolvedOxygen} mg/L
                  </small>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Quick-jump city & basin pills */}
        <div className="globe-quick-bar" aria-label="Featured global locations">
          <span>
            <Compass size={13} /> Jump to:
          </span>
          {FEATURED_HUB_IDS.map((id) => {
            const hub = GLOBE_HUBS.find((h) => h.id === id)!;
            const selected = activeReport?.matchedHub?.id === hub.id;
            return (
              <button
                key={hub.id}
                type="button"
                onClick={() => jumpToHub(hub)}
                className={selected ? 'active' : ''}
              >
                {hub.city}
              </button>
            );
          })}
        </div>
      </div>

      {/* Live Inspector Side Panel */}
      <aside className="globe-inspector" aria-label="Pointed location air and water quality">
        <div className="globe-inspector-top">
          <div className="globe-inspector-badge">
            <Globe2 size={14} />
            <span>{hoverInfo && !isPinned ? 'Live cursor target' : isPinned ? 'Pinned location' : 'Selected baseline'}</span>
          </div>
          {isPinned && (
            <button type="button" className="globe-unpin" onClick={() => setIsPinned(false)}>
              <PinOff size={13} /> Track cursor
            </button>
          )}
        </div>

        {activeReport ? (
          <>
            <div className="globe-place-header">
              <h3>{activeReport.placeName}</h3>
              <p>
                <MapPin size={13} /> {activeReport.subtitle} · {formatCoords(activeReport.coords)}
              </p>
            </div>

            <div className="globe-index-pair">
              <div className="globe-index-card">
                <div className="index-label">
                  <Wind size={15} />
                  <span>Air quality (AQI)</span>
                </div>
                <div className="index-value">{isPinned && liveOverride?.usAqi !== undefined ? Math.round(liveOverride.usAqi) : activeReport.aqi.aqi}</div>
                <div className="index-status" style={{ color: activeReport.aqi.color }}>
                  <i style={{ backgroundColor: activeReport.aqi.color }} />
                  {activeReport.aqi.label}
                </div>
                <div className="index-details">
                  <span>PM2.5: {isPinned && liveOverride?.pm25 !== undefined ? liveOverride.pm25.toFixed(1) : activeReport.air.pm25} µg/m³</span>
                  <span>NO₂: {isPinned && liveOverride?.no2 !== undefined ? liveOverride.no2.toFixed(1) : activeReport.air.no2} µg/m³</span>
                  <span>O₃: {isPinned && liveOverride?.o3 !== undefined ? liveOverride.o3.toFixed(1) : activeReport.air.o3} µg/m³</span>
                </div>
              </div>

              <div className="globe-index-card">
                <div className="index-label">
                  <Droplets size={15} />
                  <span>Water quality (WQI)</span>
                </div>
                <div className="index-value">{activeReport.wqi.wqi}</div>
                <div className="index-status" style={{ color: activeReport.wqi.color }}>
                  <i style={{ backgroundColor: activeReport.wqi.color }} />
                  {activeReport.wqi.label}
                </div>
                <div className="index-details">
                  <span>pH: {activeReport.water.ph}</span>
                  <span>DO: {activeReport.water.dissolvedOxygen} mg/L</span>
                  <span>Turbidity: {activeReport.water.turbidity} NTU</span>
                </div>
              </div>
            </div>

            <div className="globe-inspector-foot">
              <span className="pin-hint">
                <Pin size={12} /> {isPinned ? 'Click anywhere else on the globe to inspect another point.' : 'Drag to rotate · Click any point to pin its reading.'}
              </span>
              <small>
                Values shown on the globe are illustrative synthetic baselines for exploration, not live real-time measurements.
              </small>
            </div>
          </>
        ) : (
          <p className="globe-empty">Move your cursor across the globe to inspect any region or ocean basin.</p>
        )}
      </aside>
    </div>
  );
}
