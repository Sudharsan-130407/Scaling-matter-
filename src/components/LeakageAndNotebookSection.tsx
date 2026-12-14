import { useState } from 'react';
import {
  FEATURE_STATS,
  FULL_LEAKY_SCALER,
  TRAIN_SCALER,
  evaluateTestSet,
} from '../lib/knnEngine';
import { NOTEBOOK_CELLS, buildIpynbJson } from '../lib/notebookGenerator';
import { Check, CheckSquare, Copy, Download, ShieldCheck } from 'lucide-react';

export function downloadCompletedNotebook() {
  const content = buildIpynbJson();
  const blob = new Blob([content], { type: 'application/x-ipynb+json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'scaling-knn.ipynb';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function LeakageAndNotebookSection() {
  const [fitScope, setFitScope] = useState<'train_only' | 'all_leaky'>(
    'train_only'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const trainOnlyEval = evaluateTestSet('standard', 5, TRAIN_SCALER);
  const leakyEval = evaluateTestSet('standard', 5, FULL_LEAKY_SCALER);

  const activeEval = fitScope === 'train_only' ? trainOnlyEval : leakyEval;

  const handleCopyCell = async (id: string, lines: string[]) => {
    try {
      await navigator.clipboard.writeText(lines.join(''));
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS contexts; ignore silently
    }
  };

  const passItems = [
    {
      title: 'Minimum & maximum of Stops, TrafficLevel, and WeightG + dominant feature',
      result: 'Stops: 0–8 · TrafficLevel: 1–5 · WeightG: 146–4,885 g (Dominant: WeightG)',
    },
    {
      title: 'Stratified split (test_size=0.3, random_state=2, stratify=Late) raw KNN(k=5)',
      result: 'Test accuracy: 0.4444 (44.4% · 8 / 18 test orders correct)',
    },
    {
      title: 'Pipeline(StandardScaler + KNeighborsClassifier(n_neighbors=5)) fit on train only',
      result: 'Test accuracy: 0.9444 (94.4% · 17 / 18 test orders correct)',
    },
    {
      title: 'Explain accuracy change & why scaler learns mean/spread from training rows only',
      result: 'Included in markdown explanation cell & interactive leakage comparison below',
    },
  ];

  return (
    <>
      {/* Section 3: Required Check 4 & Data Leakage Explorer */}
      <section id="leakage" className="py-10 border-b border-slate-200">
        <div className="mb-6">
          <p className="text-xs font-medium text-sky-700 mb-1">
            03. Required Check 4
          </p>
          <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
            Why Accuracy Jumps and Why Scaling Must Use Training Rows Only
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Left: Concise Explanation Cards */}
          <div className="lg:col-span-6 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Why accuracy jumps from 44.4% to 94.4%
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                On raw features, <code className="font-mono text-slate-800">WeightG</code>{' '}
                spans 146 g to 4,885 g while <code className="font-mono text-slate-800">Stops</code>{' '}
                (0–8) and <code className="font-mono text-slate-800">TrafficLevel</code>{' '}
                (1–5) span single digits. Squared differences in grams are orders
                of magnitude larger, so raw KNN matches deliveries almost solely by
                parcel weight—which barely predicts lateness—and ignores route stops
                and traffic. <code className="font-mono text-slate-800">StandardScaler</code>{' '}
                centers every feature to mean 0 and standard deviation 1, giving all
                three columns equal footing in Euclidean distance.
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h3 className="text-base font-semibold text-slate-900 mb-2">
                Why the scaler must learn mean and spread from training rows only
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                If you fit <code className="font-mono text-slate-800">StandardScaler</code>{' '}
                on the full dataset before splitting, the mean and standard
                deviation absorb information from the held-out test orders. That is{' '}
                <strong className="font-semibold text-slate-900">data leakage</strong>:
                evaluation metrics no longer reflect unseen deliveries. Putting{' '}
                <code className="font-mono text-slate-800">StandardScaler()</code>{' '}
                inside <code className="font-mono text-slate-800">make_pipeline(...)</code>{' '}
                guarantees <code className="font-mono text-slate-800">.fit(X_train, y_train)</code>{' '}
                computes statistics solely from the 42 training rows and applies
                those exact parameters to <code className="font-mono text-slate-800">X_test</code>.
              </p>
            </div>
          </div>

          {/* Right: Interactive Train-Only vs Leaky Scaler Parameter Inspector */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-700" />
                  <h3 className="text-base font-semibold text-slate-900">
                    Fitted Scaler Parameters
                  </h3>
                </div>

                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setFitScope('train_only')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      fitScope === 'train_only'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Pipeline (42 train rows)
                  </button>
                  <button
                    type="button"
                    onClick={() => setFitScope('all_leaky')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      fitScope === 'all_leaky'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Leaky (all 60 rows)
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-3">Feature</th>
                      <th className="py-2 px-3 text-right">
                        {fitScope === 'train_only'
                          ? 'Train mean_'
                          : 'Leaky mean_'}
                      </th>
                      <th className="py-2 px-3 text-right">
                        {fitScope === 'train_only'
                          ? 'Train scale_ (σ)'
                          : 'Leaky scale_ (σ)'}
                      </th>
                      <th className="py-2 pl-3 text-right">Shift vs Train</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                    {FEATURE_STATS.map((stat) => {
                      const activeMean =
                        fitScope === 'train_only' ? stat.meanTrain : stat.meanAll;
                      const activeStd =
                        fitScope === 'train_only' ? stat.stdTrain : stat.stdAll;
                      const meanDelta = stat.meanAll - stat.meanTrain;
                      return (
                        <tr key={stat.key}>
                          <td className="py-3 pr-3 font-medium text-slate-900">
                            {stat.label}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-800">
                            {activeMean.toFixed(2)}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-800">
                            {activeStd.toFixed(2)}
                          </td>
                          <td className="py-3 pl-3 text-right text-xs">
                            {fitScope === 'train_only' ? (
                              <span className="text-emerald-700 font-sans font-medium">
                                Zero leakage
                              </span>
                            ) : (
                              <span className="text-amber-700">
                                {meanDelta >= 0 ? '+' : ''}
                                {meanDelta.toFixed(2)} leaked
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

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-600">
                {fitScope === 'train_only'
                  ? 'Valid evaluation: test rows never touched StandardScaler.fit()'
                  : 'Invalid evaluation: test mean/spread leaked into scaling'}
              </span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {(activeEval.accuracy * 100).toFixed(1)}% ({activeEval.correctCount}/18)
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Pass Checklist & Colab Notebook Export */}
      <section id="notebook" className="py-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-sky-700 mb-1">
              04. Deliverable &amp; Pass Checklist
            </p>
            <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
              Completed Notebook and Verification Checklist
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 max-w-3xl leading-relaxed">
              Download the completed <code className="font-mono">scaling-knn.ipynb</code>{' '}
              notebook, upload it alongside <code className="font-mono">orders.csv</code>{' '}
              in Google Colab, run all cells from the top, and share as view-only.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <a
              href="/assets/aistudio/orders_8ac1a511.csv"
              download="orders.csv"
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Download orders.csv
            </a>
            <button
              type="button"
              onClick={downloadCompletedNotebook}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg hover:bg-sky-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download scaling-knn.ipynb
            </button>
          </div>
        </div>

        {/* Pass Checklist */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">
            Required Checks Verification
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {passItems.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-100"
              >
                <CheckSquare className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-slate-900">
                    {item.title}
                  </div>
                  <div className="text-xs text-slate-600 font-mono mt-1">
                    {item.result}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Notebook Cell Preview */}
        <div className="space-y-4">
          {NOTEBOOK_CELLS.filter((c) => c.cellType === 'code').map((cell) => {
            const isCopied = copiedId === cell.id;
            return (
              <div
                key={cell.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="flex items-center justify-between px-4 py-2.5 bg-slate-50 border-b border-slate-200">
                  <span className="text-xs font-semibold text-slate-800">
                    {cell.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyCell(cell.id, cell.source)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copy cell
                      </>
                    )}
                  </button>
                </div>
                <pre className="p-4 text-xs font-mono text-slate-800 overflow-x-auto leading-relaxed">
                  <code>{cell.source.join('')}</code>
                </pre>
              </div>
            );
          })}
        </div>
      </section>
    </>
  );
}
