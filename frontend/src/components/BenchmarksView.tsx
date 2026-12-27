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
} from 'recharts';
import { Activity } from 'lucide-react';
import { BENCHMARK_METRICS } from '../data/mockData';

interface BenchmarksViewProps {
  dark: boolean;
}

export const BenchmarksView: React.FC<BenchmarksViewProps> = ({ dark }) => {
  const cardBg = dark ? 'bg-[#090c12] border-[#1d2533]' : 'bg-white border-slate-200 shadow-sm';
  const mutedText = dark ? 'text-slate-400' : 'text-slate-500';
  const dividerClass = dark ? 'divide-slate-800/60' : 'divide-slate-200';

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2.5">
        <Activity className="h-5 w-5 text-emerald-500" aria-hidden="true" />
        <div>
          <h2 className="text-lg font-bold tracking-tight text-balance">
            Validation &amp; ML Model Benchmarks
          </h2>
          <p className={`text-xs ${mutedText}`}>
            6-hour forecasting accuracy evaluated across 30-day rolling holdout telemetry
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24 }}
          className={`rounded-2xl border p-5 ${cardBg}`}
        >
          <h3 className="text-sm font-semibold">Forecast Error Comparison (RMSE vs. MAE)</h3>
          <div className="mt-4 h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={BENCHMARK_METRICS}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={dark ? '#1d2533' : '#E2E8F0'}
                  vertical={false}
                />
                <XAxis dataKey="model" tick={{ fill: '#64748B', fontSize: 10 }} />
                <YAxis tick={{ fill: '#64748B', fontSize: 11, fontFamily: 'IBM Plex Mono' }} />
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
                <Bar dataKey="rmse" name="RMSE" fill="#F59E0B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="mae" name="MAE" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, delay: 0.05 }}
          className={`rounded-2xl border p-5 ${cardBg}`}
        >
          <h3 className="text-sm font-semibold">Model Performance Ledger</h3>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr
                  className={`border-b font-mono uppercase ${mutedText} ${
                    dark ? 'border-[#1d2533]' : 'border-slate-200'
                  }`}
                >
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 pr-3">RMSE</th>
                  <th className="py-2 pr-3">R²</th>
                  <th className="py-2 pr-3">Latency</th>
                  <th className="py-2">Stage</th>
                </tr>
              </thead>
              <tbody className={`divide-y font-mono tabular-nums ${dividerClass}`}>
                {BENCHMARK_METRICS.map((m) => (
                  <tr
                    key={m.model}
                    className={`transition-colors ${
                      dark ? 'hover:bg-slate-800/30' : 'hover:bg-slate-50'
                    }`}
                  >
                    <td className="py-3 pr-3 font-sans font-medium">{m.model}</td>
                    <td className="py-3 pr-3">{m.rmse}</td>
                    <td className="py-3 pr-3 text-emerald-500">{m.r2}</td>
                    <td className="py-3 pr-3">{m.latencyMs}ms</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          m.status === 'PRODUCTION'
                            ? dark
                              ? 'bg-emerald-500/15 text-emerald-400'
                              : 'bg-emerald-50 text-emerald-700'
                            : dark
                              ? 'bg-slate-500/15 text-slate-400'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.section>
      </div>
    </div>
  );
};

