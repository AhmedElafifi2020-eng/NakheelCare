import type { IrrigationLog, PalmReport } from '../types';

export interface DashboardMetrics {
  totalLitresSaved: number;
  litresSavedLast7Days: number;
  avgPercentReduction: number;
  reportsThisWeek: number;
  highSeverityReports: number;
}

export interface DailySavingsPoint {
  date: string;
  label: string;
  litresSaved: number;
}

export interface IrrigationHistoryPoint {
  date: string;
  label: string;
  currentLitres: number;
  recommendedLitres: number;
  litresSaved: number;
  cumulativeLitresSaved: number;
}

export function getTimestampMs(value: unknown): number {
  if (!value) return 0;
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object') {
    const obj = value as { toMillis?: () => number; seconds?: number };
    if (typeof obj.toMillis === 'function') return obj.toMillis();
    if (typeof obj.seconds === 'number') return obj.seconds * 1000;
  }
  return 0;
}

export function toIsoDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDateLabel(
  isoDate: string,
  language: 'en' | 'ar' = 'en',
): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const locale = language === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US';
  return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(parsed);
}

export function computeDashboardMetrics(
  logs: IrrigationLog[],
  reports: PalmReport[],
  now: Date = new Date(),
): DashboardMetrics {
  const sevenDaysAgoDate = new Date(now);
  sevenDaysAgoDate.setHours(0, 0, 0, 0);
  sevenDaysAgoDate.setDate(sevenDaysAgoDate.getDate() - 6);
  const cutoff7DaysIso = toIsoDateString(sevenDaysAgoDate);
  const cutoff7DaysMs = sevenDaysAgoDate.getTime();

  let totalLitresSaved = 0;
  let litresSavedLast7Days = 0;
  let reductionSum = 0;
  let reductionCount = 0;

  for (const log of logs) {
    const saved = Math.max(0, Number(log.litresSaved) || 0);
    const current = Math.max(0, Number(log.currentLitres) || 0);

    totalLitresSaved += saved;
    if (log.date >= cutoff7DaysIso) {
      litresSavedLast7Days += saved;
    }
    if (current > 0) {
      reductionSum += (saved / current) * 100;
      reductionCount += 1;
    }
  }

  let reportsThisWeek = 0;
  let highSeverityReports = 0;

  for (const report of reports) {
    const createdMs = getTimestampMs(report.createdAt);
    if (createdMs >= cutoff7DaysMs) {
      reportsThisWeek += 1;
    }
    if (report.aiSeverity === 'high') {
      highSeverityReports += 1;
    }
  }

  return {
    totalLitresSaved: Math.round(totalLitresSaved),
    litresSavedLast7Days: Math.round(litresSavedLast7Days),
    avgPercentReduction:
      reductionCount > 0 ? Math.round((reductionSum / reductionCount) * 10) / 10 : 0,
    reportsThisWeek,
    highSeverityReports,
  };
}

export function buildLast30DaysSavingsSeries(
  logs: IrrigationLog[],
  now: Date = new Date(),
  language: 'en' | 'ar' = 'en',
): DailySavingsPoint[] {
  const byDate = new Map<string, number>();
  for (const log of logs) {
    const saved = Math.max(0, Number(log.litresSaved) || 0);
    byDate.set(log.date, (byDate.get(log.date) ?? 0) + saved);
  }

  const points: DailySavingsPoint[] = [];
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - 29);

  for (let i = 0; i < 30; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const iso = toIsoDateString(day);
    points.push({
      date: iso,
      label: formatShortDateLabel(iso, language),
      litresSaved: Math.round(byDate.get(iso) ?? 0),
    });
  }

  return points;
}

export function buildIrrigationHistorySeries(
  logs: IrrigationLog[],
  language: 'en' | 'ar' = 'en',
): IrrigationHistoryPoint[] {
  const sortedAsc = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  let cumulative = 0;

  return sortedAsc.map((log) => {
    const saved = Math.max(0, Number(log.litresSaved) || 0);
    cumulative += saved;
    return {
      date: log.date,
      label: formatShortDateLabel(log.date, language),
      currentLitres: Math.round(Math.max(0, Number(log.currentLitres) || 0)),
      recommendedLitres: Math.round(Math.max(0, Number(log.recommendedLitres) || 0)),
      litresSaved: Math.round(saved),
      cumulativeLitresSaved: Math.round(cumulative),
    };
  });
}
