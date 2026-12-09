import test from 'node:test';
import assert from 'node:assert/strict';
import {
  KC,
  AREA_PER_TREE_M2,
  EFFICIENCY,
  calculateIrrigationRecommendation,
  calculateForecastRecommendations,
} from './irrigation.ts';

test('exports exact editable constants', () => {
  assert.equal(KC, 0.95);
  assert.equal(AREA_PER_TREE_M2, 20);
  assert.equal(EFFICIENCY.drip, 0.8);
  assert.equal(EFFICIENCY.flood, 0.6);
});

test('calculates drip irrigation recommendation and water savings accurately', () => {
  // 6 mm/day * 0.95 * 20 * 0.8 = 91.2 L/tree/day
  const result = calculateIrrigationRecommendation({
    et0Mm: 6,
    treeCount: 100,
    irrigationType: 'drip',
    currentDailyLitres: 12000,
  });

  assert.equal(result.litresPerTree, 91.2);
  assert.equal(result.recommendedLitres, 9120);
  assert.equal(result.litresSaved, 2880);
  assert.equal(result.percentSaved, 24);
});

test('calculates flood irrigation recommendation using 0.6 factor', () => {
  // 5 mm/day * 0.95 * 20 * 0.6 = 57 L/tree/day
  const result = calculateIrrigationRecommendation({
    et0Mm: 5,
    treeCount: 50,
    irrigationType: 'flood',
    currentDailyLitres: 5000,
  });

  assert.equal(result.litresPerTree, 57);
  assert.equal(result.recommendedLitres, 2850);
  assert.equal(result.litresSaved, 2150);
  assert.equal(result.percentSaved, 43);
});

test('clamps litresSaved to 0 when current usage is below recommendation', () => {
  const result = calculateIrrigationRecommendation({
    et0Mm: 8,
    treeCount: 100,
    irrigationType: 'drip',
    currentDailyLitres: 5000,
  });

  assert.equal(result.recommendedLitres, 12160);
  assert.equal(result.litresSaved, 0);
  assert.equal(result.percentSaved, 0);
});

test('handles 3-day ET0 forecast recommendations', () => {
  const forecast = calculateForecastRecommendations(
    [
      { date: '2026-12-07', et0Mm: 5, tempMaxC: 29, windSpeedMaxKmh: 14, precipitationMm: 0 },
      { date: '2026-12-08', et0Mm: 6, tempMaxC: 31, windSpeedMaxKmh: 18, precipitationMm: 0 },
      { date: '2026-12-09', et0Mm: 4, tempMaxC: 27, windSpeedMaxKmh: 10, precipitationMm: 0.5 },
    ],
    { treeCount: 10, irrigationType: 'drip', currentDailyLitres: 1000 },
  );

  assert.equal(forecast.length, 3);
  assert.equal(forecast[0].recommendedLitres, 760);
  assert.equal(forecast[0].litresSaved, 240);
  assert.equal(forecast[1].recommendedLitres, 912);
  assert.equal(forecast[2].recommendedLitres, 608);
});

test('rejects invalid inputs', () => {
  assert.throws(() =>
    calculateIrrigationRecommendation({
      et0Mm: -1,
      treeCount: 10,
      irrigationType: 'drip',
      currentDailyLitres: 1000,
    }),
  );
  assert.throws(() =>
    calculateIrrigationRecommendation({
      et0Mm: 5,
      treeCount: 0,
      irrigationType: 'drip',
      currentDailyLitres: 1000,
    }),
  );
});
