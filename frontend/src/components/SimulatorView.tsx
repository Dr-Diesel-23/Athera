import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BrainCircuit, RotateCcw } from 'lucide-react';
import {
  AirParameters,
  WaterParameters,
  calculateAQI,
  calculateWQI,
} from '../utils/environmentalMath';
import { RadialGauge } from './RadialGauge';

interface SimulatorViewProps {
  initialAir: AirParameters;
  initialWater: WaterParameters;
  dark: boolean;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({
  initialAir,
  initialWater,
  dark,
}) => {
  const [air, setAir] = useState<AirParameters>(initialAir);
  const [water, setWater] = useState<WaterParameters>(initialWater);

  const aqi = useMemo(() => calculateAQI(air), [air]);
  const wqi = useMemo(() => calculateWQI(water), [water]);

  const cardBg = dark ? 'bg-[#090c12] border-[#1d2533]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const sliderTrack = dark ? 'bg-slate-800' : 'bg-slate-200';
  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/70';

  const handleReset = () => {
    setAir(initialAir);
    setWater(initialWater);
  };

  const Slider = ({
    id,
    label,
    value,
    min,
    max,
    step,
    unit,
    onChange,
  }: {
    id: string;
    label: string;
    value: number;
    min: number;
    max: number;
    step: number;
    unit: string;
    onChange: (val: number) => void;
  }) => (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <label htmlFor={id} className="font-medium cursor-pointer">
          {label}
        </label>
        <span className="font-mono font-semibold tabular-nums text-emerald-500">
          {value} {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`h-1.5 w-full cursor-pointer appearance-none rounded-lg accent-emerald-500 ${sliderTrack} ${focusRing}`}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <BrainCircuit className="h-5 w-5 text-emerald-500" aria-hidden="true" />
          <div>
            <h2 className="text-lg font-bold tracking-tight text-balance">
              ML Forecast &amp; Interactive &ldquo;What-If&rdquo; Sandbox
            </h2>
            <p className={`text-xs ${mutedText}`}>
              Adjust pollutant concentrations to recompute exact CPCB AQI and WAWQI scores live
            </p>
          </div>
        </div>
        <motion.button
          whileTap={{ scale: 0.97 }}
          onClick={handleReset}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${focusRing} ${
            dark
              ? 'border-[#1d2533] bg-[#090c12] hover:border-emerald-500/50'
              : 'border-slate-300 bg-white hover:border-emerald-500'
          }`}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset to Live Baseline
        </motion.button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Air Sandbox */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className={`rounded-2xl border p-5 ${cardBg}`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Air Quality Simulator (CPCB)</h3>
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors"
              style={{ color: aqi.color, backgroundColor: aqi.bgTint }}
            >
              {aqi.label}
            </span>
          </div>
          <div className="my-3">
            <RadialGauge
              value={aqi.aqi}
              max={500}
              color={aqi.color}
              label={`Dominant: ${aqi.dominantPollutant}`}
              dark={dark}
            />
          </div>
          <div className="space-y-3.5">
            <Slider
              id="sim-pm25"
              label="PM2.5"
              value={air.pm25}
              min={0}
              max={350}
              step={1}
              unit="µg/m³"
              onChange={(v) => setAir({ ...air, pm25: v })}
            />
            <Slider
              id="sim-pm10"
              label="PM10"
              value={air.pm10}
              min={0}
              max={500}
              step={1}
              unit="µg/m³"
              onChange={(v) => setAir({ ...air, pm10: v })}
            />
            <Slider
              id="sim-no2"
              label="NO₂"
              value={air.no2}
              min={0}
              max={350}
              step={1}
              unit="µg/m³"
              onChange={(v) => setAir({ ...air, no2: v })}
            />
            <Slider
              id="sim-so2"
              label="SO₂"
              value={air.so2}
              min={0}
              max={400}
              step={1}
              unit="µg/m³"
              onChange={(v) => setAir({ ...air, so2: v })}
            />
            <Slider
              id="sim-co"
              label="CO"
              value={air.co}
              min={0}
              max={20}
              step={0.1}
              unit="mg/m³"
              onChange={(v) => setAir({ ...air, co: v })}
            />
            <Slider
              id="sim-o3"
              label="O₃"
              value={air.o3}
              min={0}
              max={300}
              step={1}
              unit="µg/m³"
              onChange={(v) => setAir({ ...air, o3: v })}
            />
          </div>
        </motion.section>

        {/* Water Sandbox */}
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05 }}
          className={`rounded-2xl border p-5 ${cardBg}`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Water Quality Simulator (WAWQI)</h3>
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors"
              style={{ color: wqi.color, backgroundColor: wqi.bgTint }}
            >
              {wqi.label}
            </span>
          </div>
          <div className="my-3">
            <RadialGauge
              value={wqi.wqi}
              max={120}
              decimals={1}
              color={wqi.color}
              label={`Driver: ${wqi.primaryDriver}`}
              dark={dark}
            />
          </div>
          <div className="space-y-3.5">
            <Slider
              id="sim-ph"
              label="pH Level"
              value={water.ph}
              min={4}
              max={11}
              step={0.1}
              unit="pH"
              onChange={(v) => setWater({ ...water, ph: v })}
            />
            <Slider
              id="sim-tds"
              label="TDS"
              value={water.tds}
              min={0}
              max={1200}
              step={5}
              unit="mg/L"
              onChange={(v) => setWater({ ...water, tds: v })}
            />
            <Slider
              id="sim-turb"
              label="Turbidity"
              value={water.turbidity}
              min={0}
              max={15}
              step={0.1}
              unit="NTU"
              onChange={(v) => setWater({ ...water, turbidity: v })}
            />
            <Slider
              id="sim-do"
              label="Dissolved Oxygen"
              value={water.dissolvedOxygen}
              min={1}
              max={14}
              step={0.1}
              unit="mg/L"
              onChange={(v) => setWater({ ...water, dissolvedOxygen: v })}
            />
            <Slider
              id="sim-ec"
              label="Elec. Conductivity"
              value={water.conductivity}
              min={0}
              max={800}
              step={5}
              unit="µS/cm"
              onChange={(v) => setWater({ ...water, conductivity: v })}
            />
          </div>
        </motion.section>
      </div>
    </div>
  );
};
