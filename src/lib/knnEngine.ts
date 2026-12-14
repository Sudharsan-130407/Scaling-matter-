import { LateLabel, ORDERS_DATA, OrderRecord } from '../data/orders';

export type FeatureKey = 'stops' | 'trafficLevel' | 'weightG';

export type ScalingMethod =
  | 'raw'
  | 'standard'
  | 'minmax'
  | 'drop_weight_raw'
  | 'drop_weight_standard';

export interface FeatureRangeStat {
  key: FeatureKey;
  label: string;
  unit: string;
  min: number;
  max: number;
  span: number;
  meanAll: number;
  stdAll: number;
  meanTrain: number;
  stdTrain: number;
}

export interface NeighborResult {
  order: OrderRecord;
  distance: number;
  features: number[];
}

export interface PredictionResult {
  predicted: LateLabel;
  yesVotes: number;
  noVotes: number;
  neighbors: NeighborResult[];
}

export interface TestEvaluation {
  order: OrderRecord;
  predicted: LateLabel;
  correct: boolean;
  yesVotes: number;
  noVotes: number;
  neighbors: NeighborResult[];
}

export interface MethodSummary {
  method: ScalingMethod;
  title: string;
  shortLabel: string;
  accuracy: number;
  correctCount: number;
  totalTest: number;
  isStretch: boolean;
}

/**
 * Exact implementation of NumPy's MT19937 RandomState so that
 * stratified train_test_split(..., test_size=0.3, random_state=2, stratify=y)
 * produces the exact same 42 train / 18 test row split as scikit-learn.
 */
class NumpyRandomState {
  private readonly N = 624;
  private readonly M = 397;
  private mt: Uint32Array;
  private pos: number;

  constructor(seed: number) {
    this.mt = new Uint32Array(this.N);
    this.mt[0] = seed >>> 0;
    for (let i = 1; i < this.N; i++) {
      const prev = this.mt[i - 1] ^ (this.mt[i - 1] >>> 30);
      this.mt[i] = (Math.imul(1812433253, prev) + i) >>> 0;
    }
    this.pos = this.N;
  }

  private rkRandom(): number {
    if (this.pos === this.N) {
      for (let kk = 0; kk < this.N - this.M; kk++) {
        const y = (this.mt[kk] & 0x80000000) | (this.mt[kk + 1] & 0x7fffffff);
        this.mt[kk] =
          (this.mt[kk + this.M] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0;
      }
      for (let kk = this.N - this.M; kk < this.N - 1; kk++) {
        const y = (this.mt[kk] & 0x80000000) | (this.mt[kk + 1] & 0x7fffffff);
        this.mt[kk] =
          (this.mt[kk + (this.M - this.N)] ^
            (y >>> 1) ^
            (y & 1 ? 0x9908b0df : 0)) >>>
          0;
      }
      const y = (this.mt[this.N - 1] & 0x80000000) | (this.mt[0] & 0x7fffffff);
      this.mt[this.N - 1] =
        (this.mt[this.M - 1] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0;
      this.pos = 0;
    }

    let y = this.mt[this.pos++];
    y ^= y >>> 11;
    y ^= (y << 7) & 0x9d2c5680;
    y ^= (y << 15) & 0xefc60000;
    y ^= y >>> 18;
    return y >>> 0;
  }

  private rkInterval(maxVal: number): number {
    if (maxVal === 0) return 0;
    let mask = maxVal;
    mask |= mask >>> 1;
    mask |= mask >>> 2;
    mask |= mask >>> 4;
    mask |= mask >>> 8;
    mask |= mask >>> 16;

    while (true) {
      const val = (this.rkRandom() & mask) >>> 0;
      if (val <= maxVal) return val;
    }
  }

  permutation(input: number | number[]): number[] {
    const arr =
      typeof input === 'number'
        ? Array.from({ length: input }, (_, i) => i)
        : [...input];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = this.rkInterval(i);
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }
}

export interface StratifiedSplit {
  trainOrders: OrderRecord[];
  testOrders: OrderRecord[];
  trainIndices: number[];
  testIndices: number[];
}

export function getStratifiedSplit(): StratifiedSplit {
  const noIndices: number[] = [];
  const yesIndices: number[] = [];
  ORDERS_DATA.forEach((row, idx) => {
    if (row.late === 'no') noIndices.push(idx);
    else yesIndices.push(idx);
  });

  // 60 rows * 0.3 = 18 test, 42 train.
  // no: 32 * 0.7 = 22.4 -> 22 train, 10 test
  // yes: 28 * 0.7 = 19.6 -> 20 train, 8 test
  const rng = new NumpyRandomState(2);
  const p0 = rng.permutation(noIndices.length);
  const p1 = rng.permutation(yesIndices.length);

  const rawTrain = [
    ...p0.slice(0, 22).map((i) => noIndices[i]),
    ...p1.slice(0, 20).map((i) => yesIndices[i]),
  ];
  const rawTest = [
    ...p0.slice(22).map((i) => noIndices[i]),
    ...p1.slice(20).map((i) => yesIndices[i]),
  ];

  const trainIndices = rng.permutation(rawTrain);
  const testIndices = rng.permutation(rawTest);

  return {
    trainOrders: trainIndices.map((i) => ORDERS_DATA[i]),
    testOrders: testIndices.map((i) => ORDERS_DATA[i]),
    trainIndices,
    testIndices,
  };
}

export const SPLIT_DATA = getStratifiedSplit();

function computeMeanStd(values: number[]): { mean: number; std: number } {
  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance =
    values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  return { mean, std: Math.sqrt(variance) };
}

export function getFeatureRangeStats(): FeatureRangeStat[] {
  const specs: Array<{ key: FeatureKey; label: string; unit: string }> = [
    { key: 'stops', label: 'Stops', unit: 'stops' },
    { key: 'trafficLevel', label: 'TrafficLevel', unit: 'level (1–5)' },
    { key: 'weightG', label: 'WeightG', unit: 'grams' },
  ];

  return specs.map(({ key, label, unit }) => {
    const allVals = ORDERS_DATA.map((r) => r[key]);
    const trainVals = SPLIT_DATA.trainOrders.map((r) => r[key]);
    const min = Math.min(...allVals);
    const max = Math.max(...allVals);
    const allStats = computeMeanStd(allVals);
    const trainStats = computeMeanStd(trainVals);

    return {
      key,
      label,
      unit,
      min,
      max,
      span: max - min,
      meanAll: allStats.mean,
      stdAll: allStats.std,
      meanTrain: trainStats.mean,
      stdTrain: trainStats.std,
    };
  });
}

export const FEATURE_STATS = getFeatureRangeStats();

export interface FittedScaler {
  means: [number, number, number];
  stds: [number, number, number];
  mins: [number, number, number];
  maxs: [number, number, number];
}

export function fitScaler(orders: OrderRecord[]): FittedScaler {
  const cols: FeatureKey[] = ['stops', 'trafficLevel', 'weightG'];
  const means: number[] = [];
  const stds: number[] = [];
  const mins: number[] = [];
  const maxs: number[] = [];

  for (const col of cols) {
    const vals = orders.map((o) => o[col]);
    const { mean, std } = computeMeanStd(vals);
    means.push(mean);
    stds.push(std || 1);
    mins.push(Math.min(...vals));
    maxs.push(Math.max(...vals));
  }

  return {
    means: means as [number, number, number],
    stds: stds as [number, number, number],
    mins: mins as [number, number, number],
    maxs: maxs as [number, number, number],
  };
}

export const TRAIN_SCALER = fitScaler(SPLIT_DATA.trainOrders);
export const FULL_LEAKY_SCALER = fitScaler(ORDERS_DATA);

export function transformPoint(
  point: Pick<OrderRecord, 'stops' | 'trafficLevel' | 'weightG'>,
  method: ScalingMethod,
  scaler: FittedScaler = TRAIN_SCALER
): number[] {
  const raw = [point.stops, point.trafficLevel, point.weightG];
  switch (method) {
    case 'raw':
      return raw;
    case 'standard':
      return raw.map((v, i) => (v - scaler.means[i]) / scaler.stds[i]);
    case 'minmax':
      return raw.map(
        (v, i) => (v - scaler.mins[i]) / (scaler.maxs[i] - scaler.mins[i] || 1)
      );
    case 'drop_weight_raw':
      return [point.stops, point.trafficLevel];
    case 'drop_weight_standard':
      return [
        (point.stops - scaler.means[0]) / scaler.stds[0],
        (point.trafficLevel - scaler.means[1]) / scaler.stds[1],
      ];
  }
}

export function euclideanDistance(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) {
    const diff = a[i] - b[i];
    sum += diff * diff;
  }
  return Math.sqrt(sum);
}

export function predictSinglePoint(
  query: Pick<OrderRecord, 'stops' | 'trafficLevel' | 'weightG'>,
  method: ScalingMethod,
  k: number = 5,
  scaler: FittedScaler = TRAIN_SCALER
): PredictionResult {
  const queryVec = transformPoint(query, method, scaler);
  const scored = SPLIT_DATA.trainOrders.map((trainOrder) => {
    const trainVec = transformPoint(trainOrder, method, scaler);
    return {
      order: trainOrder,
      distance: euclideanDistance(queryVec, trainVec),
      features: trainVec,
    };
  });

  scored.sort((a, b) => a.distance - b.distance);
  const neighbors = scored.slice(0, k);
  const yesVotes = neighbors.filter((n) => n.order.late === 'yes').length;
  const noVotes = k - yesVotes;
  const predicted: LateLabel = yesVotes > noVotes ? 'yes' : 'no';

  return { predicted, yesVotes, noVotes, neighbors };
}

export function evaluateTestSet(
  method: ScalingMethod,
  k: number = 5,
  scaler: FittedScaler = TRAIN_SCALER
): { accuracy: number; correctCount: number; evaluations: TestEvaluation[] } {
  const evaluations = SPLIT_DATA.testOrders.map((order) => {
    const pred = predictSinglePoint(order, method, k, scaler);
    return {
      order,
      predicted: pred.predicted,
      correct: pred.predicted === order.late,
      yesVotes: pred.yesVotes,
      noVotes: pred.noVotes,
      neighbors: pred.neighbors,
    };
  });

  const correctCount = evaluations.filter((e) => e.correct).length;
  return {
    accuracy: correctCount / evaluations.length,
    correctCount,
    evaluations,
  };
}

export function getAllMethodSummaries(k: number = 5): MethodSummary[] {
  const configs: Array<{
    method: ScalingMethod;
    title: string;
    shortLabel: string;
    isStretch: boolean;
  }> = [
    {
      method: 'raw',
      title: 'Raw Features (Unscaled)',
      shortLabel: 'Raw KNN',
      isStretch: false,
    },
    {
      method: 'standard',
      title: 'StandardScaler Pipeline',
      shortLabel: 'StandardScaler',
      isStretch: false,
    },
    {
      method: 'minmax',
      title: 'MinMaxScaler Pipeline',
      shortLabel: 'MinMaxScaler',
      isStretch: true,
    },
    {
      method: 'drop_weight_raw',
      title: 'Drop WeightG (Stops + Traffic)',
      shortLabel: 'Drop WeightG',
      isStretch: true,
    },
  ];

  return configs.map((cfg) => {
    const res = evaluateTestSet(cfg.method, k, TRAIN_SCALER);
    return {
      ...cfg,
      accuracy: res.accuracy,
      correctCount: res.correctCount,
      totalTest: res.evaluations.length,
    };
  });
}

export interface DistanceDecomposition {
  orderA: OrderRecord;
  orderB: OrderRecord;
  rawTotalDist: number;
  rawContributions: Array<{
    label: string;
    diff: number;
    squaredDiff: number;
    sharePercent: number;
  }>;
  scaledTotalDist: number;
  scaledContributions: Array<{
    label: string;
    diff: number;
    squaredDiff: number;
    sharePercent: number;
  }>;
}

export function decomposePairDistance(
  orderA: OrderRecord,
  orderB: OrderRecord
): DistanceDecomposition {
  const rawVecA = transformPoint(orderA, 'raw');
  const rawVecB = transformPoint(orderB, 'raw');
  const stdVecA = transformPoint(orderA, 'standard');
  const stdVecB = transformPoint(orderB, 'standard');
  const labels = ['Stops', 'TrafficLevel', 'WeightG'];

  const rawSq = rawVecA.map((v, i) => (v - rawVecB[i]) ** 2);
  const rawSumSq = rawSq.reduce((a, b) => a + b, 0) || 1;
  const stdSq = stdVecA.map((v, i) => (v - stdVecB[i]) ** 2);
  const stdSumSq = stdSq.reduce((a, b) => a + b, 0) || 1;

  return {
    orderA,
    orderB,
    rawTotalDist: Math.sqrt(rawSq.reduce((a, b) => a + b, 0)),
    rawContributions: labels.map((label, i) => ({
      label,
      diff: rawVecA[i] - rawVecB[i],
      squaredDiff: rawSq[i],
      sharePercent: (rawSq[i] / rawSumSq) * 100,
    })),
    scaledTotalDist: Math.sqrt(stdSq.reduce((a, b) => a + b, 0)),
    scaledContributions: labels.map((label, i) => ({
      label,
      diff: stdVecA[i] - stdVecB[i],
      squaredDiff: stdSq[i],
      sharePercent: (stdSq[i] / stdSumSq) * 100,
    })),
  };
}

export interface DummyCasePreset {
  id: string;
  title: string;
  kind: 'Ordinary Case' | 'Boundary / Heavy Weight Case';
  description: string;
  stops: number;
  trafficLevel: number;
  weightG: number;
  expectedIntuition: LateLabel;
}

export const DUMMY_PRESETS: DummyCasePreset[] = [
  {
    id: 'ordinary',
    title: 'Ordinary Light Route',
    kind: 'Ordinary Case',
    description:
      'Typical low-stop, quiet-traffic delivery (2 stops, traffic 2, 1,500 g).',
    stops: 2,
    trafficLevel: 2,
    weightG: 1500,
    expectedIntuition: 'no',
  },
  {
    id: 'boundary-heavy',
    title: 'Heavy Parcel on Quiet Route',
    kind: 'Boundary / Heavy Weight Case',
    description:
      'Only 1 stop and quiet traffic (1), yet maximum parcel weight (4,850 g). Raw KNN ignores the easy route and matches heavy late parcels.',
    stops: 1,
    trafficLevel: 1,
    weightG: 4850,
    expectedIntuition: 'no',
  },
];
