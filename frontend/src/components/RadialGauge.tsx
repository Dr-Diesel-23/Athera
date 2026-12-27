import React from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from './AnimatedNumber';

interface RadialGaugeProps {
  value: number;
  max: number;
  color: string;
  label: string;
  sublabel?: string;
  decimals?: number;
  dark: boolean;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  max,
  color,
  label,
  sublabel,
  decimals = 0,
  dark,
}) => {
  const clamped = Math.max(0, Math.min(value, max));
  const ratio = clamped / max;

  // Semi-circle geometry (180 degrees)
  const size = 232;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2 - 8;
  const cx = size / 2;
  const cy = size / 2 + 10;

  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  // Needle rotates from -90deg (left, ratio=0) to +90deg (right, ratio=1)
  const needleRotationDeg = -90 + ratio * 180;

  const trackColor = dark ? '#1d2533' : '#E2E8F0';
  const tickColor = dark ? '#334155' : '#CBD5E1';
  const centerFill = dark ? '#090c12' : '#FFFFFF';
  const labelColor = dark ? 'text-slate-400' : 'text-slate-500';
  const sublabelColor = dark ? 'text-slate-500' : 'text-slate-400';

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      <svg
        width={size}
        height={size / 2 + 34}
        viewBox={`0 0 ${size} ${size / 2 + 34}`}
        className="overflow-visible"
        aria-hidden="true"
      >
        {/* Subtle tick marks */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const a = Math.PI - t * Math.PI;
          const x1 = cx + (radius + 11) * Math.cos(a);
          const y1 = cy - (radius + 11) * Math.sin(a);
          const x2 = cx + (radius + 16) * Math.cos(a);
          const y2 = cy - (radius + 16) * Math.sin(a);
          return (
            <line
              key={t}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={tickColor}
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}

        {/* Background arc */}
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {/* Active value arc */}
        <motion.path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={false}
          animate={{ strokeDashoffset: dashOffset, stroke: color }}
          transition={{ type: 'spring', stiffness: 120, damping: 20 }}
        />

        {/* Smooth spring-animated Needle */}
        <motion.g
          initial={false}
          animate={{ rotate: needleRotationDeg }}
          transition={{ type: 'spring', stiffness: 130, damping: 18 }}
          style={{ originX: `${cx}px`, originY: `${cy}px` }}
        >
          <line
            x1={cx}
            y1={cy}
            x2={cx}
            y2={cy - (radius - 14)}
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
        </motion.g>

        <circle
          cx={cx}
          cy={cy}
          r="5.5"
          fill={centerFill}
          stroke={color}
          strokeWidth="2.5"
        />

        {/* Scale labels */}
        <text
          x={cx - radius}
          y={cy + 20}
          textAnchor="middle"
          className="font-mono text-[10px] fill-slate-500 tabular-nums"
        >
          0
        </text>
        <text
          x={cx + radius}
          y={cy + 20}
          textAnchor="middle"
          className="font-mono text-[10px] fill-slate-500 tabular-nums"
        >
          {max}
        </text>
      </svg>

      {/* Center numeric readout */}
      <div className="-mt-10 flex flex-col items-center">
        <AnimatedNumber
          value={value}
          decimals={decimals}
          className="font-mono text-4xl font-bold tracking-tight leading-none"
          style={{ color }}
        />
        <span className={`mt-1.5 text-[11px] font-semibold uppercase tracking-wider ${labelColor}`}>
          {label}
        </span>
        {sublabel && (
          <span className={`mt-0.5 text-[10px] font-mono ${sublabelColor}`}>{sublabel}</span>
        )}
      </div>
    </div>
  );
};
