import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEMO_CURRENT_DAILY_LITRES,
  createDemoPalmThumbnailDataUri,
  generateDemoIrrigationLogs,
  generateDemoPalmReports,
  isDemoRecord,
} from './demoData';

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

test('generates 30 days of irrigation logs ending today and skips existing dates', () => {
  const now = new Date('2026-12-08T12:00:00Z');
  const existingDates = new Set(['2026-12-08', '2026-12-01']);

  const logs = generateDemoIrrigationLogs({
    farmId: 'farm_1',
    treeCount: 120,
    irrigationType: 'drip',
    existingDates,
    now,
  });

  assert.equal(logs.length, 28);
  for (const log of logs) {
    assert.equal(log.isDemo, true);
    assert.equal(log.currentLitres, DEMO_CURRENT_DAILY_LITRES);
    assert.ok(log.et0Mm >= 3.0 && log.et0Mm <= 5.5);
    assert.equal(
      log.litresSaved,
      Math.round(Math.max(0, log.currentLitres - log.recommendedLitres) * 10) / 10,
    );
    assert.equal(existingDates.has(log.date), false);
  }
});

test('generates 12 realistic demo reports within 15 km including bilingual advice and 2 weevil warnings', () => {
  const now = new Date('2026-12-08T12:00:00Z');
  const farmLat = 23.6525;
  const farmLon = 53.7056;

  const reports = generateDemoPalmReports({
    farmId: 'farm_1',
    farmLatitude: farmLat,
    farmLongitude: farmLon,
    now,
  });

  assert.equal(reports.length, 12);

  const weevilReports = reports.filter(
    (r) => r.aiIssue === 'possible red palm weevil signs',
  );
  assert.equal(weevilReports.length, 2);
  for (const w of weevilReports) {
    assert.equal(w.aiSeverity, 'high');
    assert.equal(w.needsExpert, true);
  }

  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setHours(0, 0, 0, 0);
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  const recentCount = reports.filter(
    (r) => r.createdAtDate.getTime() >= sevenDaysAgo.getTime(),
  ).length;
  assert.ok(recentCount >= 3);

  for (const r of reports) {
    assert.equal(r.isDemo, true);
    assert.ok(r.thumbnail.startsWith('data:image/svg+xml'));
    assert.ok(r.observations.length > 0);
    assert.equal(r.observationsAr.length, r.observations.length);
    assert.ok(r.possibleCauses.length > 0);
    assert.equal(r.possibleCausesAr.length, r.possibleCauses.length);
    assert.ok(r.recommendedActions.length > 0);
    assert.equal(r.recommendedActionsAr.length, r.recommendedActions.length);
    assert.ok(r.adviceEn.length > 10);
    assert.ok(r.adviceAr.length > 10);

    const distKm = haversineKm(farmLat, farmLon, r.latitude, r.longitude);
    assert.ok(distKm <= 15, `Expected report within 15 km, got ${distKm} km`);
  }
});

test('creates valid compact green palm SVG data URI thumbnail', () => {
  const uri = createDemoPalmThumbnailDataUri();
  assert.ok(uri.startsWith('data:image/svg+xml;utf8,'));
  assert.ok(uri.length < 4000);
});

test('isDemoRecord returns true only when isDemo is strictly boolean true', () => {
  assert.equal(isDemoRecord({ isDemo: true }), true);
  assert.equal(isDemoRecord({ isDemo: false }), false);
  assert.equal(isDemoRecord({ isDemo: 'true' }), false);
  assert.equal(isDemoRecord({}), false);
  assert.equal(isDemoRecord(null), false);
  assert.equal(isDemoRecord(undefined), false);
});

test('calling generateDemoIrrigationLogs twice with existing dates adds zero duplicates', () => {
  const now = new Date('2026-12-08T12:00:00Z');
  const firstRun = generateDemoIrrigationLogs({
    farmId: 'farm_1',
    treeCount: 120,
    irrigationType: 'drip',
    existingDates: new Set(),
    now,
  });
  assert.equal(firstRun.length, 30);

  const existingDates = new Set(firstRun.map((l) => l.date));
  const secondRun = generateDemoIrrigationLogs({
    farmId: 'farm_1',
    treeCount: 120,
    irrigationType: 'drip',
    existingDates,
    now,
  });
  assert.equal(secondRun.length, 0);
});
