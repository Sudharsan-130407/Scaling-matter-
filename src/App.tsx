import { FeatureRangeSection } from './components/FeatureRangeSection';
import { KnnSandboxSection } from './components/KnnSandboxSection';
import {
  LeakageAndNotebookSection,
  downloadCompletedNotebook,
} from './components/LeakageAndNotebookSection';
import { Download } from 'lucide-react';

export function App() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Scaling Lab
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <a
              href="#ranges"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Feature Ranges
            </a>
            <a
              href="#simulation"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              KNN Simulation
            </a>
            <a
              href="#leakage"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Leakage Explorer
            </a>
            <a
              href="#notebook"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Notebook Export
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={downloadCompletedNotebook}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download .ipynb
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="max-w-[1200px] mx-auto px-6 pb-16">
        {/* Concise Hero Header */}
        <section className="pt-10 pb-8 border-b border-slate-200">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
            <span>Sample Courier B</span>
            <span aria-hidden="true">·</span>
            <span>60 Synthetic Orders</span>
            <span aria-hidden="true">·</span>
            <span>KNeighborsClassifier (k = 5)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-slate-900 max-w-2xl text-balance">
            See why feature scaling matters in k-nearest neighbours
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl leading-relaxed">
            Inspect how one wide-range column (<code className="font-mono text-slate-800">WeightG</code>)
            silences route stops and traffic in raw Euclidean distance—and how a
            training-only <code className="font-mono text-slate-800">StandardScaler</code>{' '}
            pipeline lifts test accuracy from{' '}
            <strong className="font-semibold text-slate-900 tabular-nums">44.4%</strong>{' '}
            to{' '}
            <strong className="font-semibold text-emerald-700 tabular-nums">94.4%</strong>.
          </p>
        </section>

        <FeatureRangeSection />
        <KnnSandboxSection />
        <LeakageAndNotebookSection />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Synthetic practice dataset from Sample Courier B (CC0 1.0).
          </span>
          <span>
            Exact parity with scikit-learn stratified split (test_size=0.3, random_state=2).
          </span>
        </div>
      </footer>
    </div>
  );
}

export default App;
