import { useMemo, useState } from 'react';
import { OrderRecord } from '../data/orders';
import {
  DUMMY_PRESETS,
  SPLIT_DATA,
  ScalingMethod,
  TRAIN_SCALER,
  evaluateTestSet,
  getAllMethodSummaries,
  predictSinglePoint,
} from '../lib/knnEngine';
import { CheckCircle2, RotateCcw, SlidersHorizontal, XCircle } from 'lucide-react';

type PlotAxes = 'stops_weight' | 'stops_traffic' | 'traffic_weight';

export function KnnSandboxSection() {
  const [method, setMethod] = useState<ScalingMethod>('raw');
  const [k, setK] = useState<number>(5);
  const [axes, setAxes] = useState<PlotAxes>('stops_weight');
  const [queryMode, setQueryMode] = useState<'test_order' | 'dummy'>('test_order');
  const [selectedTestId, setSelectedTestId] = useState<string>(
    SPLIT_DATA.testOrders[0].orderId
  );

  // Custom / Dummy parcel sliders
  const [dummyStops, setDummyStops] = useState<number>(1);
  const [dummyTraffic, setDummyTraffic] = useState<number>(1);
  const [dummyWeight, setDummyWeight] = useState<number>(4850);

  const methodSummaries = useMemo(() => getAllMethodSummaries(k), [k]);
  const evaluation = useMemo(
    () => evaluateTestSet(method, k, TRAIN_SCALER),
    [method, k]
  );

  const activeTestEval = useMemo(
    () =>
      evaluation.evaluations.find((e) => e.order.orderId === selectedTestId) ??
      evaluation.evaluations[0],
    [evaluation, selectedTestId]
  );

  const dummyPrediction = useMemo(
    () =>
      predictSinglePoint(
        {
          stops: dummyStops,
          trafficLevel: dummyTraffic,
          weightG: dummyWeight,
        },
        method,
        k,
        TRAIN_SCALER
      ),
    [dummyStops, dummyTraffic, dummyWeight, method, k]
  );

  const activeQuery =
    queryMode === 'test_order'
      ? {
          id: activeTestEval.order.orderId,
          stops: activeTestEval.order.stops,
          trafficLevel: activeTestEval.order.trafficLevel,
          weightG: activeTestEval.order.weightG,
          actual: activeTestEval.order.late,
          predicted: activeTestEval.predicted,
          yesVotes: activeTestEval.yesVotes,
          noVotes: activeTestEval.noVotes,
          neighbors: activeTestEval.neighbors,
          correct: activeTestEval.correct,
        }
      : {
          id: 'Custom Parcel',
          stops: dummyStops,
          trafficLevel: dummyTraffic,
          weightG: dummyWeight,
          actual: null,
          predicted: dummyPrediction.predicted,
          yesVotes: dummyPrediction.yesVotes,
          noVotes: dummyPrediction.noVotes,
          neighbors: dummyPrediction.neighbors,
          correct: null,
        };

  // Coordinate mapping for SVG plot (viewBox 640 x 420)
  const plotBounds = { left: 56, right: 616, top: 24, bottom: 368 };
  const plotW = plotBounds.right - plotBounds.left;
  const plotH = plotBounds.bottom - plotBounds.top;

  const isScaledVisual = method === 'standard' || method === 'minmax';

  const getCoordValues = (
    p: Pick<OrderRecord, 'stops' | 'trafficLevel' | 'weightG'>
  ): { x: number; y: number } => {
    const s = isScaledVisual
      ? (p.stops - TRAIN_SCALER.means[0]) / TRAIN_SCALER.stds[0]
      : p.stops;
    const t = isScaledVisual
      ? (p.trafficLevel - TRAIN_SCALER.means[1]) / TRAIN_SCALER.stds[1]
      : p.trafficLevel;
    const w = isScaledVisual
      ? (p.weightG - TRAIN_SCALER.means[2]) / TRAIN_SCALER.stds[2]
      : p.weightG;

    if (axes === 'stops_weight') return { x: s, y: w };
    if (axes === 'stops_traffic') return { x: s, y: t };
    return { x: t, y: w };
  };

  const axisRanges = useMemo(() => {
    if (isScaledVisual) {
      return {
        xMin: -2.2,
        xMax: 2.2,
        yMin: -2.2,
        yMax: 2.2,
        xLabel:
          axes === 'traffic_weight'
            ? 'TrafficLevel (z-score σ)'
            : 'Stops (z-score σ)',
        yLabel:
          axes === 'stops_traffic'
            ? 'TrafficLevel (z-score σ)'
            : 'WeightG (z-score σ)',
      };
    }

    const xMin = axes === 'traffic_weight' ? 0.5 : -0.5;
    const xMax = axes === 'traffic_weight' ? 5.5 : 8.5;
    const yMin = axes === 'stops_traffic' ? 0.5 : 0;
    const yMax = axes === 'stops_traffic' ? 5.5 : 5100;

    return {
      xMin,
      xMax,
      yMin,
      yMax,
      xLabel:
        axes === 'traffic_weight'
          ? 'TrafficLevel (1 to 5)'
          : 'Stops (0 to 8)',
      yLabel:
        axes === 'stops_traffic'
          ? 'TrafficLevel (1 to 5)'
          : 'WeightG (grams)',
    };
  }, [axes, isScaledVisual]);

  const toSvg = (pt: Pick<OrderRecord, 'stops' | 'trafficLevel' | 'weightG'>) => {
    const { x, y } = getCoordValues(pt);
    const sx =
      plotBounds.left +
      ((x - axisRanges.xMin) / (axisRanges.xMax - axisRanges.xMin)) * plotW;
    const sy =
      plotBounds.bottom -
      ((y - axisRanges.yMin) / (axisRanges.yMax - axisRanges.yMin)) * plotH;
    return { cx: sx, cy: sy };
  };

  const neighborIds = new Set(
    activeQuery.neighbors.map((n) => n.order.orderId)
  );
  const querySvg = toSvg(activeQuery);

  const methodTabs: Array<{ id: ScalingMethod; label: string }> = [
    { id: 'raw', label: 'Raw Features' },
    { id: 'standard', label: 'StandardScaler' },
    { id: 'minmax', label: 'MinMaxScaler' },
    { id: 'drop_weight_raw', label: 'Drop WeightG' },
  ];

  const xTicks = isScaledVisual
    ? [-2, -1, 0, 1, 2]
    : axes === 'traffic_weight'
      ? [1, 2, 3, 4, 5]
      : [0, 2, 4, 6, 8];

  const yTicks = isScaledVisual
    ? [-2, -1, 0, 1, 2]
    : axes === 'stops_traffic'
      ? [1, 2, 3, 4, 5]
      : [0, 1000, 2000, 3000, 4000, 5000];

  return (
    <section id="simulation" className="py-10 border-b border-slate-200">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-sky-700 mb-1">
            02. Required Checks 2 &amp; 3 · Interactive Simulation
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            K-Nearest Neighbours Before and After Scaling
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">
            Stratified split (<code className="font-mono">test_size=0.3</code>,{' '}
            <code className="font-mono">random_state=2</code>,{' '}
            <code className="font-mono">stratify=Late</code>): 42 training orders
            and 18 test orders. Click any test point or test a custom parcel to
            inspect which 5 training neighbours drive the vote.
          </p>
        </div>

        {/* Segmented Method Toggle */}
        <div
          className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg self-start md:self-auto"
          role="tablist"
          aria-label="Feature scaling method"
        >
          {methodTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={method === tab.id}
              onClick={() => setMethod(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                method === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Two-Zone Sandbox Split: 65% Stage / 35% Control Deck */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Zone: Interactive Plot Canvas */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-900">
                Neighbour Map
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-slate-600">
                {method === 'raw'
                  ? 'Unscaled space (WeightG dominates vertical distance)'
                  : method === 'standard'
                    ? 'Standardized z-score space (all features weighted equally)'
                    : method === 'minmax'
                      ? 'MinMax [0, 1] scaled space'
                      : '2D space without WeightG'}
              </span>
            </div>

            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'stops_weight', label: 'Stops × WeightG' },
                  { id: 'stops_traffic', label: 'Stops × Traffic' },
                  { id: 'traffic_weight', label: 'Traffic × WeightG' },
                ] as const
              ).map((ax) => (
                <button
                  key={ax.id}
                  type="button"
                  onClick={() => setAxes(ax.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    axes === ax.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ax.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full overflow-hidden">
            <svg
              viewBox="0 0 640 410"
              className="w-full h-auto select-none"
              role="img"
              aria-label="Scatter plot of Courier B training and test orders showing k nearest neighbors"
            >
              {/* Grid lines */}
              {xTicks.map((tick) => {
                const x =
                  plotBounds.left +
                  ((tick - axisRanges.xMin) /
                    (axisRanges.xMax - axisRanges.xMin)) *
                    plotW;
                return (
                  <g key={`xt-${tick}`}>
                    <line
                      x1={x}
                      y1={plotBounds.top}
                      x2={x}
                      y2={plotBounds.bottom}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === 0 && isScaledVisual ? '' : '3 3'}
                      strokeWidth={tick === 0 && isScaledVisual ? 1.5 : 1}
                    />
                    <text
                      x={x}
                      y={plotBounds.bottom + 18}
                      textAnchor="middle"
                      className="fill-slate-500 text-[11px] font-mono"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {yTicks.map((tick) => {
                const y =
                  plotBounds.bottom -
                  ((tick - axisRanges.yMin) /
                    (axisRanges.yMax - axisRanges.yMin)) *
                    plotH;
                return (
                  <g key={`yt-${tick}`}>
                    <line
                      x1={plotBounds.left}
                      y1={y}
                      x2={plotBounds.right}
                      y2={y}
                      stroke="#E2E8F0"
                      strokeDasharray={tick === 0 && isScaledVisual ? '' : '3 3'}
                      strokeWidth={tick === 0 && isScaledVisual ? 1.5 : 1}
                    />
                    <text
                      x={plotBounds.left - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-500 text-[11px] font-mono"
                    >
                      {tick}
                    </text>
                  </g>
                );
              })}

              {/* Plot Frame */}
              <rect
                x={plotBounds.left}
                y={plotBounds.top}
                width={plotW}
                height={plotH}
                fill="none"
                stroke="#CBD5E1"
                strokeWidth="1"
              />

              {/* Axis Labels */}
              <text
                x={(plotBounds.left + plotBounds.right) / 2}
                y={404}
                textAnchor="middle"
                className="fill-slate-700 text-[12px] font-medium"
              >
                {axisRanges.xLabel}
              </text>
              <text
                x={14}
                y={(plotBounds.top + plotBounds.bottom) / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${(plotBounds.top + plotBounds.bottom) / 2})`}
                className="fill-slate-700 text-[12px] font-medium"
              >
                {axisRanges.yLabel}
              </text>

              {/* Neighbor Connection Rays */}
              {activeQuery.neighbors.map((n, idx) => {
                const nPos = toSvg(n.order);
                const strokeColor =
                  n.order.late === 'yes' ? '#DC2626' : '#0284C7';
                return (
                  <g key={`ray-${n.order.orderId}`}>
                    <line
                      x1={querySvg.cx}
                      y1={querySvg.cy}
                      x2={nPos.cx}
                      y2={nPos.cy}
                      stroke={strokeColor}
                      strokeWidth={idx === 0 ? 2 : 1.5}
                      strokeDasharray="4 3"
                      strokeOpacity={0.8}
                    />
                  </g>
                );
              })}

              {/* Training Points (42 rows): Circles = On Time (no), Diamonds = Late (yes) */}
              {SPLIT_DATA.trainOrders.map((o) => {
                const { cx, cy } = toSvg(o);
                const isNeighbor = neighborIds.has(o.orderId);
                const isLate = o.late === 'yes';
                const fill = isLate ? '#DC2626' : '#0284C7';
                const opacity = isNeighbor ? 1 : 0.42;

                return (
                  <g key={o.orderId} opacity={opacity}>
                    {isNeighbor && (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={10}
                        fill="none"
                        stroke={fill}
                        strokeWidth={1.75}
                      />
                    )}
                    {isLate ? (
                      <polygon
                        points={`${cx},${cy - 5.5} ${cx + 5.5},${cy} ${cx},${cy + 5.5} ${cx - 5.5},${cy}`}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth={1}
                      />
                    ) : (
                      <circle
                        cx={cx}
                        cy={cy}
                        r={4.5}
                        fill={fill}
                        stroke="#FFFFFF"
                        strokeWidth={1}
                      />
                    )}
                    {isNeighbor && (
                      <text
                        x={cx + 8}
                        y={cy - 7}
                        className="fill-slate-900 text-[10px] font-mono font-semibold"
                      >
                        {o.orderId}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Test Points (18 clickable points) */}
              {evaluation.evaluations.map((ev) => {
                const { cx, cy } = toSvg(ev.order);
                const isSelected =
                  queryMode === 'test_order' &&
                  ev.order.orderId === selectedTestId;
                const stroke = ev.order.late === 'yes' ? '#991B1B' : '#075985';

                return (
                  <g
                    key={ev.order.orderId}
                    onClick={() => {
                      setQueryMode('test_order');
                      setSelectedTestId(ev.order.orderId);
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isSelected ? 7.5 : 4.5}
                      fill={ev.correct ? '#FFFFFF' : '#FEF3C7'}
                      stroke={stroke}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    {!ev.correct && (
                      <text
                        x={cx}
                        y={cy + 3}
                        textAnchor="middle"
                        className="fill-amber-900 text-[8px] font-bold pointer-events-none"
                      >
                        !
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Active Query Reticle */}
              <g pointerEvents="none">
                <circle
                  cx={querySvg.cx}
                  cy={querySvg.cy}
                  r={13}
                  fill="none"
                  stroke="#0F172A"
                  strokeWidth={2}
                />
                <text
                  x={querySvg.cx}
                  y={querySvg.cy - 17}
                  textAnchor="middle"
                  className="fill-slate-900 text-[11px] font-mono font-semibold"
                >
                  {activeQuery.id}
                </text>
              </g>
            </svg>
          </div>

          {/* Plot Legend (Clean unboxed typographic row, dual-encoded shapes) */}
          <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" fill="#0284C7" />
              </svg>
              Train: On Time (no)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <polygon points="6,1 11,6 6,11 1,6" fill="#DC2626" />
              </svg>
              Train: Late (yes)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1.5" />
              </svg>
              Test order (click to inspect)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" fill="#FEF3C7" stroke="#0F172A" strokeWidth="1.5" />
                <text x="6" y="8.5" textAnchor="middle" fontSize="7" fontWeight="bold" fill="#78350F">!</text>
              </svg>
              Misclassified test order
            </span>
          </div>
        </div>

        {/* Right Zone: Control & Concept Deck */}
        <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {/* k Neighbors Slider */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="k-slider"
                  className="text-xs font-semibold text-slate-800 flex items-center gap-1.5"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                  Neighbors (k): <span className="font-mono tabular-nums">{k}</span>
                </label>
                {k !== 5 && (
                  <button
                    type="button"
                    onClick={() => setK(5)}
                    className="inline-flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900 font-medium"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset k=5
                  </button>
                )}
              </div>
              <input
                id="k-slider"
                type="range"
                min={1}
                max={11}
                step={2}
                value={k}
                onChange={(e) => setK(Number(e.target.value))}
                className="w-full accent-sky-600 cursor-pointer"
              />
              <div className="flex justify-between text-[11px] font-mono text-slate-400 mt-0.5">
                <span>1</span>
                <span>3</span>
                <span>5 (required)</span>
                <span>7</span>
                <span>9</span>
                <span>11</span>
              </div>
            </div>

            {/* Query Mode Tabs: 18 Test Orders vs Dummy Boundary Parcel */}
            <div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-3">
                <button
                  type="button"
                  onClick={() => setQueryMode('test_order')}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    queryMode === 'test_order'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  18 Test Orders
                </button>
                <button
                  type="button"
                  onClick={() => setQueryMode('dummy')}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    queryMode === 'dummy'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Dummy &amp; Boundary Cases
                </button>
              </div>

              {queryMode === 'test_order' ? (
                <div className="grid grid-cols-6 gap-1.5">
                  {evaluation.evaluations.map((ev) => {
                    const isSelected = ev.order.orderId === selectedTestId;
                    return (
                      <button
                        key={ev.order.orderId}
                        type="button"
                        onClick={() => setSelectedTestId(ev.order.orderId)}
                        title={`${ev.order.orderId}: predicted ${ev.predicted}, actual ${ev.order.late}`}
                        className={`py-1.5 px-1 text-xs font-mono tabular-nums rounded-md border transition-colors ${
                          isSelected
                            ? 'bg-slate-900 text-white border-slate-900'
                            : ev.correct
                              ? 'bg-slate-50 text-slate-700 border-slate-200 hover:border-slate-400'
                              : 'bg-amber-50 text-amber-900 border-amber-300 hover:border-amber-500'
                        }`}
                      >
                        {ev.order.orderId}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {DUMMY_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setDummyStops(preset.stops);
                          setDummyTraffic(preset.trafficLevel);
                          setDummyWeight(preset.weightG);
                        }}
                        className="text-left p-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-colors"
                      >
                        <div className="text-[11px] font-medium text-sky-700">
                          {preset.kind}
                        </div>
                        <div className="text-xs font-semibold text-slate-900 mt-0.5">
                          {preset.title}
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-700 font-medium">Stops</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {dummyStops} stops
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={8}
                        value={dummyStops}
                        onChange={(e) => setDummyStops(Number(e.target.value))}
                        className="w-full accent-sky-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-700 font-medium">TrafficLevel</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          Level {dummyTraffic}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={5}
                        value={dummyTraffic}
                        onChange={(e) => setDummyTraffic(Number(e.target.value))}
                        className="w-full accent-sky-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-700 font-medium">WeightG</span>
                        <span className="font-mono tabular-nums text-slate-900">
                          {dummyWeight.toLocaleString()} g
                        </span>
                      </div>
                      <input
                        type="range"
                        min={100}
                        max={5000}
                        step={50}
                        value={dummyWeight}
                        onChange={(e) => setDummyWeight(Number(e.target.value))}
                        className="w-full accent-sky-600"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Active Query Verdict & Neighbor Table */}
            <div className="pt-3 border-t border-slate-100">
              <div className="flex items-center justify-between mb-2">
                <div>
                  <span className="text-xs font-semibold text-slate-900">
                    {activeQuery.id}
                  </span>
                  <span className="text-xs text-slate-500 ml-2 font-mono tabular-nums">
                    S:{activeQuery.stops} · T:{activeQuery.trafficLevel} ·{' '}
                    {activeQuery.weightG}g
                  </span>
                </div>
                {activeQuery.correct !== null && (
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      activeQuery.correct ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {activeQuery.correct ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Correct
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        Wrong
                      </>
                    )}
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg mb-3">
                <span>
                  Vote:{' '}
                  <strong className="font-semibold text-slate-900">
                    Late = {activeQuery.predicted}
                  </strong>{' '}
                  <span className="text-slate-500 font-mono tabular-nums">
                    ({activeQuery.yesVotes} yes / {activeQuery.noVotes} no)
                  </span>
                </span>
                {activeQuery.actual !== null && (
                  <span className="text-slate-600">
                    Actual:{' '}
                    <strong className="font-mono text-slate-900">
                      {activeQuery.actual}
                    </strong>
                  </span>
                )}
              </div>

              <div className="text-[11px] font-medium text-slate-500 mb-1.5">
                Closest {k} Training Neighbours
              </div>
              <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                {activeQuery.neighbors.map((n, idx) => (
                  <div
                    key={n.order.orderId}
                    className="grid grid-cols-12 items-center text-xs py-1 px-2 rounded bg-slate-50 font-mono tabular-nums"
                  >
                    <span className="col-span-2 text-slate-400">#{idx + 1}</span>
                    <span className="col-span-2 font-semibold text-slate-800">
                      {n.order.orderId}
                    </span>
                    <span className="col-span-5 text-slate-600 text-[11px]">
                      S:{n.order.stops} T:{n.order.trafficLevel} {n.order.weightG}g
                    </span>
                    <span
                      className={`col-span-3 text-right font-semibold ${
                        n.order.late === 'yes' ? 'text-red-700' : 'text-sky-700'
                      }`}
                    >
                      {n.order.late} ({n.distance.toFixed(2)})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width 4-Column Model Comparison Strip below split */}
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {methodSummaries.map((item) => {
          const isActive = item.method === method;
          const pct = (item.accuracy * 100).toFixed(1);
          return (
            <button
              key={item.method}
              type="button"
              onClick={() => setMethod(item.method)}
              className={`text-left p-4 rounded-xl border transition-colors ${
                isActive
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-900 border-slate-200 hover:border-slate-400'
              }`}
            >
              <div
                className={`text-xs ${
                  isActive ? 'text-slate-300' : 'text-slate-500'
                }`}
              >
                {item.isStretch ? 'Optional stretch' : 'Required check'}
              </div>
              <div className="text-sm font-semibold mt-0.5 truncate">
                {item.title}
              </div>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-display font-semibold tabular-nums">
                  {pct}%
                </span>
                <span
                  className={`text-xs font-mono tabular-nums ${
                    isActive ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  {item.correctCount}/{item.totalTest} correct
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
