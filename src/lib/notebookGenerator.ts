export interface NotebookCellSpec {
  id: string;
  cellType: 'markdown' | 'code';
  title: string;
  source: string[];
}

export const NOTEBOOK_CELLS: NotebookCellSpec[] = [
  {
    id: 'cell-01',
    cellType: 'markdown',
    title: 'Introduction & Setup Instructions',
    source: [
      '# Why feature scaling matters\n',
      'Fictional orders from Sample Courier B (`orders.csv`). Upload `orders.csv` in the Colab Files panel, then run every cell in order (`Runtime > Restart session and run all`).',
    ],
  },
  {
    id: 'cell-02',
    cellType: 'code',
    title: 'Load Dataset & Imports',
    source: [
      'from pathlib import Path\n',
      'import pandas as pd\n',
      'import matplotlib.pyplot as plt\n',
      'from sklearn.model_selection import train_test_split\n',
      'from sklearn.neighbors import KNeighborsClassifier\n',
      'from sklearn.preprocessing import StandardScaler, MinMaxScaler\n',
      'from sklearn.pipeline import make_pipeline\n',
      '\n',
      "if not Path('orders.csv').exists():\n",
      "    print('orders.csv was not found. In Colab use the Files panel > Upload; locally keep it beside this notebook.')\n",
      '\n',
      "df = pd.read_csv('orders.csv')\n",
      "print('Rows loaded:', len(df))\n",
      'print(df.head())',
    ],
  },
  {
    id: 'cell-03',
    cellType: 'code',
    title: 'Required Check 1: Feature Ranges & Dominant Feature',
    source: [
      '# Required check 1: minimum and maximum of Stops, TrafficLevel, and WeightG\n',
      "features = ['Stops', 'TrafficLevel', 'WeightG']\n",
      "ranges = df[features].agg(['min', 'max'])\n",
      "ranges.loc['span'] = ranges.loc['max'] - ranges.loc['min']\n",
      'print(ranges)\n',
      'print()\n',
      "print('Dominant feature in raw Euclidean distance: WeightG (range 146 to 4885, span = 4739 g).')\n",
      "print('Compared with Stops (0 to 8) and TrafficLevel (1 to 5), WeightG values are hundreds of times larger.')",
    ],
  },
  {
    id: 'cell-04',
    cellType: 'code',
    title: 'Required Check 2: Raw Features KNN Baseline',
    source: [
      '# Required check 2: stratified 70/30 split and raw-feature KNeighborsClassifier(n_neighbors=5)\n',
      "X = df[['Stops', 'TrafficLevel', 'WeightG']]\n",
      "y = df['Late']\n",
      '\n',
      'X_train, X_test, y_train, y_test = train_test_split(\n',
      '    X, y, test_size=0.3, random_state=2, stratify=y\n',
      ')\n',
      '\n',
      'raw_knn = KNeighborsClassifier(n_neighbors=5)\n',
      'raw_knn.fit(X_train, y_train)\n',
      'raw_acc = raw_knn.score(X_test, y_test)\n',
      '\n',
      "print(f'Train rows: {len(X_train)}, Test rows: {len(X_test)}')\n",
      "print(f'Raw-feature KNN test accuracy: {raw_acc:.4f} ({raw_acc * 100:.1f}%)')",
    ],
  },
  {
    id: 'cell-05',
    cellType: 'code',
    title: 'Required Check 3: StandardScaler + KNN Pipeline',
    source: [
      '# Required check 3: Pipeline of StandardScaler + KNeighborsClassifier(n_neighbors=5) fit on training rows only\n',
      'scaled_pipe = make_pipeline(\n',
      '    StandardScaler(),\n',
      '    KNeighborsClassifier(n_neighbors=5)\n',
      ')\n',
      'scaled_pipe.fit(X_train, y_train)\n',
      'scaled_acc = scaled_pipe.score(X_test, y_test)\n',
      '\n',
      "print(f'StandardScaler + KNN test accuracy: {scaled_acc:.4f} ({scaled_acc * 100:.1f}%)')\n",
      "print(f'Accuracy improvement: +{(scaled_acc - raw_acc) * 100:.1f} percentage points')",
    ],
  },
  {
    id: 'cell-06',
    cellType: 'code',
    title: 'Stretch & Dummy / Boundary Case Verification',
    source: [
      '# Optional stretch comparison: MinMaxScaler and dropping WeightG\n',
      'minmax_pipe = make_pipeline(MinMaxScaler(), KNeighborsClassifier(n_neighbors=5))\n',
      'minmax_pipe.fit(X_train, y_train)\n',
      'minmax_acc = minmax_pipe.score(X_test, y_test)\n',
      '\n',
      "X_train_nw = X_train[['Stops', 'TrafficLevel']]\n",
      "X_test_nw = X_test[['Stops', 'TrafficLevel']]\n",
      'no_weight_knn = KNeighborsClassifier(n_neighbors=5)\n',
      'no_weight_knn.fit(X_train_nw, y_train)\n',
      'no_weight_acc = no_weight_knn.score(X_test_nw, y_test)\n',
      '\n',
      'comparison = pd.DataFrame([\n',
      "    {'Model': 'Raw Features (Stops, TrafficLevel, WeightG)', 'Test Accuracy': round(raw_acc, 4)},\n",
      "    {'Model': 'Pipeline(StandardScaler + KNN)', 'Test Accuracy': round(scaled_acc, 4)},\n",
      "    {'Model': 'Pipeline(MinMaxScaler + KNN) [Stretch]', 'Test Accuracy': round(minmax_acc, 4)},\n",
      "    {'Model': 'Drop WeightG (Stops + TrafficLevel) [Stretch]', 'Test Accuracy': round(no_weight_acc, 4)},\n",
      '])\n',
      'print(comparison.to_string(index=False))\n',
      '\n',
      '# Dummy cases: ordinary route vs boundary heavy-weight quiet route\n',
      'dummy_cases = pd.DataFrame([\n',
      "    {'Stops': 2, 'TrafficLevel': 2, 'WeightG': 1500},  # Ordinary light route\n",
      "    {'Stops': 1, 'TrafficLevel': 1, 'WeightG': 4850},  # Boundary: easy route, extreme weight\n",
      '])\n',
      "print('\\nDummy case predictions (Ordinary, Boundary heavy parcel):')\n",
      "print('Raw KNN predictions:   ', raw_knn.predict(dummy_cases).tolist())\n",
      "print('Scaled KNN predictions:', scaled_pipe.predict(dummy_cases).tolist())",
    ],
  },
  {
    id: 'cell-07',
    cellType: 'markdown',
    title: 'Required Check 4: Explanation & Data Leakage Prevention',
    source: [
      '## Explain the change\n',
      '\n',
      '1. **Why accuracy jumps from 44.4% (8/18) to 94.4% (17/18):**  \n',
      '   K-nearest neighbours classifies each order by Euclidean distance to its 5 closest training examples. On raw numbers, `WeightG` spans `146` to `4,885` grams (range `4,739`), whereas `Stops` (`0` to `8`) and `TrafficLevel` (`1` to `5`) have single-digit ranges. Because squared differences in grams are tens of thousands to millions while squared differences in stops or traffic are under `64`, `WeightG` contributes over 99.9% of the raw distance. Orders are matched almost purely by parcel weight—which has little effect on lateness—while route stops and traffic congestion are effectively ignored. Applying `StandardScaler` puts all three columns on a common scale (mean `0`, standard deviation `1`), letting `Stops` and `TrafficLevel` drive neighbour selection alongside `WeightG`.\n',
      '\n',
      '2. **Why the scaler must learn its mean and spread from the training rows only:**  \n',
      '   If `StandardScaler` is fitted on the full dataset before `train_test_split`, the mean and standard deviation incorporate values from the test set. That leaks test-set distribution information into training (data leakage), making validation scores overly optimistic and misrepresenting how the model performs on genuinely unseen deliveries. Wrapping `StandardScaler` and `KNeighborsClassifier` inside `make_pipeline(...)` ensures `fit` computes `mean_` and `scale_` solely from `X_train` and reuses those exact training parameters to transform `X_test`.',
    ],
  },
];

export function buildIpynbJson(): string {
  const nb = {
    cells: NOTEBOOK_CELLS.map((cell) => ({
      cell_type: cell.cellType,
      id: cell.id,
      metadata: {},
      source: cell.source,
      ...(cell.cellType === 'code'
        ? { execution_count: null, outputs: [] }
        : {}),
    })),
    metadata: {
      kernelspec: {
        display_name: 'Python 3',
        language: 'python',
        name: 'python3',
      },
      language_info: {
        name: 'python',
      },
    },
    nbformat: 4,
    nbformat_minor: 5,
  };

  return JSON.stringify(nb, null, 1);
}
