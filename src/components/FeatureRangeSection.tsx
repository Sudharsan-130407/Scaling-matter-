import { useMemo, useState } from 'react';
import { ORDERS_DATA } from '../data/orders';
import { FEATURE_STATS, decomposePairDistance } from '../lib/knnEngine';
import { ArrowRight, Scale } from 'lucide-react';

export function FeatureRangeSection() {
  const [orderAId, setOrderAId] = useState('B07');
  const [orderBId, setOrderBId] = useState('B34');

  const orderA = useMemo(
    () => ORDERS_DATA.find((o) => o.orderId === orderAId) ?? ORDERS_DATA[0],
    [orderAId]
  );
  const orderB = useMemo(
    () => ORDERS_DATA.find((o) => o.orderId === orderBId) ?? ORDERS_DATA[1],
    [orderBId]
  );

  const pair = useMemo(
    () => decomposePairDistance(orderA, orderB),
    [orderA, orderB]
  );

  return (
    <section id="ranges" className="py-10 border-b border-slate-200">
      <div className="mb-6">
        <p className="text-xs font-medium text-sky-700 mb-1">
          01. Required Check 1
        </p>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
          Feature Ranges and Distance Dominance
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">
          All 60 Courier B deliveries have single-digit counts for{' '}
          <code className="font-mono text-slate-800">Stops</code> and{' '}
          <code className="font-mono text-slate-800">TrafficLevel</code>, while{' '}
          <code className="font-mono text-slate-800">WeightG</code> spans nearly
          five thousand grams. Because k-nearest neighbours measures straight-line
          Euclidean distance, <strong className="font-semibold text-slate-900">WeightG</strong>{' '}
          dominates the raw distance calculation.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Min / Max / Span Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-semibold text-slate-900">
                Dataset Range Summary (n = 60 orders)
              </h3>
              <span className="text-xs text-slate-500">
                orders.csv
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 pr-4">Feature</th>
                    <th className="py-2.5 px-3 text-right">Min</th>
                    <th className="py-2.5 px-3 text-right">Max</th>
                    <th className="py-2.5 px-3 text-right">Span (Max − Min)</th>
                    <th className="py-2.5 pl-3 text-right">Scale Impact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {FEATURE_STATS.map((stat) => {
                    const isDominant = stat.key === 'weightG';
                    return (
                      <tr
                        key={stat.key}
                        className={isDominant ? 'bg-amber-50/50' : ''}
                      >
                        <td className="py-3 pr-4">
                          <div className="font-mono font-medium text-slate-900">
                            {stat.label}
                          </div>
                          <div className="text-xs text-slate-500">
                            {stat.unit}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                          {stat.min.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                          {stat.max.toLocaleString()}
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {stat.span.toLocaleString()}
                        </td>
                        <td className="py-3 pl-3 text-right">
                          {isDominant ? (
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-800">
                              <Scale className="w-3.5 h-3.5" />
                              Dominates distance
                            </span>
                          ) : (
                            <span className="text-xs text-slate-500">
                              Negligible raw weight
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100">
            <div className="text-xs font-medium text-slate-600 mb-2.5">
              Relative Span Comparison (proportional to maximum numeric spread)
            </div>
            <div className="space-y-2.5">
              {FEATURE_STATS.map((stat) => {
                const widthPct = Math.max((stat.span / 4739) * 100, 1.2);
                const isDominant = stat.key === 'weightG';
                return (
                  <div key={stat.key} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-3 font-mono text-slate-700 truncate">
                      {stat.label}
                    </span>
                    <div className="col-span-7 h-2.5 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={`h-full rounded-sm transition-all duration-200 ${
                          isDominant ? 'bg-amber-600' : 'bg-sky-600'
                        }`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <span className="col-span-2 text-right font-mono tabular-nums text-slate-700">
                      {stat.span.toLocaleString()}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Pairwise Distance Calculator */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-slate-900">
                Euclidean Distance Anatomy
              </h3>
              <button
                type="button"
                onClick={() => {
                  setOrderAId('B07');
                  setOrderBId('B34');
                }}
                className="text-xs font-medium text-sky-700 hover:text-sky-900 transition-colors whitespace-nowrap shrink-0"
              >
                Reset example pair
              </button>
            </div>
            <p className="text-xs text-slate-600 mb-4 leading-relaxed">
              Compare any two orders to see how much each column contributes to{' '}
              <span className="font-mono">d² = ΔStops² + ΔTraffic² + ΔWeightG²</span>{' '}
              before and after <code className="font-mono">StandardScaler</code>.
            </p>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 mb-4">
              <div>
                <label
                  htmlFor="order-a-select"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Order A
                </label>
                <select
                  id="order-a-select"
                  value={orderAId}
                  onChange={(e) => setOrderAId(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {ORDERS_DATA.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.orderId} · S:{o.stops} T:{o.trafficLevel} W:{o.weightG}g ({o.late})
                    </option>
                  ))}
                </select>
              </div>
              <ArrowRight className="w-4 h-4 text-slate-400 mt-5" />
              <div>
                <label
                  htmlFor="order-b-select"
                  className="block text-xs font-medium text-slate-600 mb-1"
                >
                  Order B
                </label>
                <select
                  id="order-b-select"
                  value={orderBId}
                  onChange={(e) => setOrderBId(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  {ORDERS_DATA.map((o) => (
                    <option key={o.orderId} value={o.orderId}>
                      {o.orderId} · S:{o.stops} T:{o.trafficLevel} W:{o.weightG}g ({o.late})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Raw vs Scaled Share Bars */}
            <div className="space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-900">
                    Raw Euclidean Distance
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    d = {pair.rawTotalDist.toFixed(2)}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {pair.rawContributions.map((c) => (
                    <div key={c.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-4 font-mono text-slate-700">
                        {c.label}
                      </span>
                      <div className="col-span-5 h-2 bg-slate-200 rounded-sm overflow-hidden">
                        <div
                          className={`h-full ${
                            c.label === 'WeightG' ? 'bg-amber-600' : 'bg-sky-600'
                          }`}
                          style={{ width: `${Math.max(c.sharePercent, 0.5)}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right font-mono tabular-nums text-slate-800">
                        {c.sharePercent.toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-semibold text-slate-900">
                    StandardScaler Distance
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    d = {pair.scaledTotalDist.toFixed(2)}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {pair.scaledContributions.map((c) => (
                    <div key={c.label} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-4 font-mono text-slate-700">
                        {c.label}
                      </span>
                      <div className="col-span-5 h-2 bg-slate-200 rounded-sm overflow-hidden">
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${Math.max(c.sharePercent, 0.5)}%` }}
                        />
                      </div>
                      <span className="col-span-3 text-right font-mono tabular-nums text-slate-800">
                        {c.sharePercent.toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
