export const KC = 0.95;
export const AREA_PER_TREE_M2 = 20;
export const EFFICIENCY = {
  drip: 0.8,
  flood: 0.6,
} as const;

export type IrrigationType = keyof typeof EFFICIENCY;

export interface IrrigationInput {
  et0Mm: number;
  treeCount: number;
  irrigationType: IrrigationType;
  currentDailyLitres: number;
}

export interface IrrigationResult {
  et0Mm: number;
  irrigationType: IrrigationType;
  efficiency: number;
  litresPerTree: number;
  recommendedLitres: number;
  currentLitres: number;
  litresSaved: number;
  percentSaved: number;
}

export interface ForecastDayInput {
  date: string;
  et0Mm: number;
  tempMaxC: number;
  windSpeedMaxKmh: number;
  precipitationMm: number;
}

export interface ForecastIrrigationDay extends ForecastDayInput {
  litresPerTree: number;
  recommendedLitres: number;
  litresSaved: number;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function calculateIrrigationRecommendation(
  input: IrrigationInput,
): IrrigationResult {
  const { et0Mm, treeCount, irrigationType, currentDailyLitres } = input;

  if (!Number.isFinite(et0Mm) || et0Mm < 0) {
    throw new Error('ET0 must be a non-negative finite number.');
  }
  if (!Number.isFinite(treeCount) || treeCount < 1) {
    throw new Error('Tree count must be at least 1.');
  }
  if (!Number.isFinite(currentDailyLitres) || currentDailyLitres < 0) {
    throw new Error('Current daily litres must be a non-negative finite number.');
  }
  if (!(irrigationType in EFFICIENCY)) {
    throw new Error('Irrigation type must be "drip" or "flood".');
  }

  const efficiency = EFFICIENCY[irrigationType];
  const rawLitresPerTree = et0Mm * KC * AREA_PER_TREE_M2 * efficiency;
  const rawTotalLitres = rawLitresPerTree * treeCount;

  const litresPerTree = roundTo(rawLitresPerTree, 2);
  const recommendedLitres = roundTo(rawTotalLitres, 1);
  const currentLitres = roundTo(currentDailyLitres, 1);
  const litresSaved = roundTo(Math.max(0, currentLitres - recommendedLitres), 1);
  const percentSaved =
    currentLitres > 0 ? roundTo((litresSaved / currentLitres) * 100, 1) : 0;

  return {
    et0Mm: roundTo(et0Mm, 2),
    irrigationType,
    efficiency,
    litresPerTree,
    recommendedLitres,
    currentLitres,
    litresSaved,
    percentSaved,
  };
}

export function calculateForecastRecommendations(
  forecastDays: ForecastDayInput[],
  params: Omit<IrrigationInput, 'et0Mm'>,
): ForecastIrrigationDay[] {
  return forecastDays.map((day) => {
    const calc = calculateIrrigationRecommendation({
      et0Mm: day.et0Mm,
      ...params,
    });
    return {
      ...day,
      litresPerTree: calc.litresPerTree,
      recommendedLitres: calc.recommendedLitres,
      litresSaved: calc.litresSaved,
    };
  });
}
