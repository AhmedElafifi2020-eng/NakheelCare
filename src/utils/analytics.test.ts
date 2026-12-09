import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildIrrigationHistorySeries,
  buildLast30DaysSavingsSeries,
  computeDashboardMetrics,
} from './analytics.ts';
import type { IrrigationLog, PalmReport } from '../types/index.ts';

const NOW = new Date('2026-12-08T12:00:00');

const SAMPLE_LOGS: IrrigationLog[] = [
  {
    id: 'f1_2026-11-20',
    ownerUid: 'u1',
    farmId: 'f1',
    date: '2026-11-20',
    et0Mm: 5.0,
    recommendedLitres: 7500,
    currentLitres: 10000,
    litresSaved: 2500,
  },
  {
    id: 'f1_2026-12-05',
    ownerUid: 'u1',
    farmId: 'f1',
    date: '2026-12-05',
    et0Mm: 4.5,
    recommendedLitres: 7000,
    currentLitres: 10000,
    litresSaved: 3000,
  },
  {
    id: 'f1_2026-12-08',
    ownerUid: 'u1',
    farmId: 'f1',
    date: '2026-12-08',
    et0Mm: 4.0,
    recommendedLitres: 6000,
    currentLitres: 10000,
    litresSaved: 4000,
  },
];

const SAMPLE_REPORTS: PalmReport[] = [
  {
    id: 'r1',
    ownerUid: 'u1',
    farmId: 'f1',
    thumbnail: '',
    symptoms: ['oozing brown liquid'],
    aiIssue: 'Possible Red Palm Weevil signs',
    aiSeverity: 'high',
    aiConfidence: 82,
    aiAdvice: 'Contact agriculture authority.',
    latitude: 23.65,
    longitude: 53.7,
    createdAt: new Date('2026-12-07T09:00:00'),
  },
  {
    id: 'r2',
    ownerUid: 'u1',
    farmId: 'f1',
    thumbnail: '',
    symptoms: [],
    aiIssue: 'Healthy date palm',
    aiSeverity: 'low',
    aiConfidence: 91,
    aiAdvice: 'No action needed.',
    latitude: 23.65,
    longitude: 53.7,
    createdAt: new Date('2026-11-15T09:00:00'),
  },
];

test('computes dashboard summary KPIs accurately', () => {
  const metrics = computeDashboardMetrics(SAMPLE_LOGS, SAMPLE_REPORTS, NOW);
  assert.equal(metrics.totalLitresSaved, 9500);
  assert.equal(metrics.litresSavedLast7Days, 7000);
  assert.equal(metrics.avgPercentReduction, 31.7); // (25 + 30 + 40) / 3 = 31.666 -> 31.7
  assert.equal(metrics.reportsThisWeek, 1);
  assert.equal(metrics.highSeverityReports, 1);
});

test('builds a 30-day savings series ending today', () => {
  const series = buildLast30DaysSavingsSeries(SAMPLE_LOGS, NOW);
  assert.equal(series.length, 30);
  assert.equal(series[series.length - 1].date, '2026-12-08');
  assert.equal(series[series.length - 1].litresSaved, 4000);
  const nov20 = series.find((p) => p.date === '2026-11-20');
  assert.equal(nov20?.litresSaved, 2500);
});

test('builds chronological irrigation history series with cumulative savings', () => {
  const history = buildIrrigationHistorySeries([...SAMPLE_LOGS].reverse());
  assert.equal(history.length, 3);
  assert.equal(history[0].date, '2026-11-20');
  assert.equal(history[0].cumulativeLitresSaved, 2500);
  assert.equal(history[1].cumulativeLitresSaved, 5500);
  assert.equal(history[2].cumulativeLitresSaved, 9500);
});
