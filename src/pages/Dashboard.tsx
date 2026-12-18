import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Camera,
  Droplets,
  Leaf,
  MapPin,
  ShieldAlert,
  TrendingDown,
} from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { DashboardMap } from '../components/DashboardMap';
import { SkeletonLoader } from '../components/SkeletonLoader';
import {
  buildLast30DaysSavingsSeries,
  computeDashboardMetrics,
} from '../utils/analytics';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatLocalizedDate,
  formatNumber,
  translateCropType,
  translateIssueName,
  translateSeverityLabel,
} from '../i18n/translations';
import type { Farm, IrrigationLog, NavTab, PalmReport, PalmSeverity } from '../types';

interface DashboardProps {
  farm: Farm | null;
  reports: PalmReport[];
  irrigationLogs: IrrigationLog[];
  loadingData: boolean;
  onNavigate: (tab: NavTab) => void;
}

const SEVERITY_BADGE_CLASS: Record<PalmSeverity, string> = {
  low: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  medium: 'bg-orange-100 text-orange-900 border border-orange-300',
  high: 'bg-red-100 text-red-900 border border-red-300',
};

export function Dashboard({
  farm,
  reports,
  irrigationLogs,
  loadingData,
  onNavigate,
}: DashboardProps) {
  const { language, isRtl, t } = useLanguage();

  const metrics = useMemo(
    () => computeDashboardMetrics(irrigationLogs, reports),
    [irrigationLogs, reports],
  );

  const chartSeries = useMemo(
    () => buildLast30DaysSavingsSeries(irrigationLogs, new Date(), language),
    [irrigationLogs, language],
  );

  const recentReports = useMemo(() => reports.slice(0, 5), [reports]);
  const hasDemoData = useMemo(
    () => reports.some((r) => r.isDemo === true) || irrigationLogs.some((l) => l.isDemo === true),
    [reports, irrigationLogs],
  );

  if (loadingData) {
    return <SkeletonLoader variant="dashboard" label={t.dashboard.loading} />;
  }

  return (
    <div className="space-y-6">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-7 shadow-sm">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -end-16 w-48 h-48 rounded-full bg-[#1F6B43]/8"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <BrandLogo size="md" />
                <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#175233]">
                  {t.brandName}
                </span>
              </div>
              {hasDemoData && (
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-950 border border-amber-300 whitespace-nowrap">
                  {t.common.includesDemoData}
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#152419] leading-tight text-balance">
              {t.dashboard.heroTagline}
            </h1>

            <p className="text-sm sm:text-base text-[#4D5B50] leading-relaxed">
              {farm
                ? t.dashboard.subtitleFarm(
                    farm.name,
                    translateCropType(farm.cropType, language),
                    farm.treeCount,
                  )
                : t.dashboard.subtitleDefault}
            </p>
          </div>

          <div className="grid grid-cols-1 min-[340px]:grid-cols-2 sm:flex sm:items-center gap-2.5 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('check')}
              className="min-h-[48px] px-3.5 sm:px-5 py-3 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] text-white font-semibold text-[13px] min-[360px]:text-sm flex items-center justify-center gap-2 shadow-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6B43] focus-visible:ring-offset-2 cursor-pointer"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.dashboard.checkMyPalmsBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('irrigation')}
              className="min-h-[48px] px-3.5 sm:px-5 py-3 rounded-2xl bg-[#EAE1CE] hover:bg-[#DFD2B6] active:scale-[0.99] text-[#175233] font-semibold text-[13px] min-[360px]:text-sm flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F6B43] focus-visible:ring-offset-2 cursor-pointer"
            >
              <Droplets className="w-4 h-4 shrink-0" />
              <span className="truncate">{t.dashboard.irrigationAdviceBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* How It Works (3 Steps) */}
      <section aria-label={t.dashboard.howItWorksTitle} className="space-y-3">
        <h2 className="font-display text-lg font-bold text-[#152419]">
          {t.dashboard.howItWorksTitle}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-4 sm:p-5 shadow-sm flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1F6B43]/10 text-[#1F6B43] flex items-center justify-center shrink-0">
              <MapPin className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#152419]">
                {t.dashboard.step1Title}
              </h3>
              <p className="text-xs sm:text-sm text-[#4D5B50] leading-relaxed">
                {t.dashboard.step1Body}
              </p>
            </div>
          </div>

          <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-4 sm:p-5 shadow-sm flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#1F6B43]/10 text-[#1F6B43] flex items-center justify-center shrink-0">
              <Camera className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#152419]">
                {t.dashboard.step2Title}
              </h3>
              <p className="text-xs sm:text-sm text-[#4D5B50] leading-relaxed">
                {t.dashboard.step2Body}
              </p>
            </div>
          </div>

          <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-4 sm:p-5 shadow-sm flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-2xl bg-[#C28D38]/15 text-[#8A5F1B] flex items-center justify-center shrink-0">
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0 space-y-1">
              <h3 className="font-display text-sm sm:text-base font-bold text-[#152419]">
                {t.dashboard.step3Title}
              </h3>
              <p className="text-xs sm:text-sm text-[#4D5B50] leading-relaxed">
                {t.dashboard.step3Body}
              </p>
            </div>
          </div>
        </div>
      </section>

      {!farm && (
        <div className="rounded-3xl bg-[#FBF9F4] border border-amber-300 p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#152419]">
              {t.dashboard.setupBannerTitle}
            </h2>
            <p className="text-sm text-[#4D5B50]">{t.dashboard.setupBannerBody}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('farm')}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-all cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>{t.dashboard.setupBannerBtn}</span>
          </button>
        </div>
      )}

      {/* 5 Summary Cards */}
      <section aria-label={t.dashboard.kpiSummaryAria} className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="col-span-2 lg:col-span-1 bg-[#1F6B43] text-white rounded-3xl border border-[#175233] p-4 sm:p-5 shadow-sm space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-100">
            <Droplets className="w-3.5 h-3.5 shrink-0" />
            <span>{t.dashboard.kpiTotalSaved}</span>
          </div>
          <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums break-words">
            {formatNumber(metrics.totalLitresSaved, language)} {t.common.litresUnit}
          </p>
          <p className="text-xs text-emerald-100 tabular-nums">
            {t.dashboard.kpiAcrossLogs(irrigationLogs.length)}
          </p>
        </div>

        <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-3.5 sm:p-5 shadow-sm space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#5A675C]">{t.dashboard.kpiSaved7Days}</p>
          <p className="font-display text-xl min-[360px]:text-2xl sm:text-3xl font-bold text-[#175233] tabular-nums break-words">
            {formatNumber(metrics.litresSavedLast7Days, language)} {t.common.litresUnit}
          </p>
          <p className="text-xs text-[#6B766A]">{t.dashboard.kpiRecentWeek}</p>
        </div>

        <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-3.5 sm:p-5 shadow-sm space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5A675C]">
            <TrendingDown className="w-3.5 h-3.5 text-[#1F6B43] shrink-0" />
            <span>{t.dashboard.kpiAvgReduction}</span>
          </div>
          <p className="font-display text-xl min-[360px]:text-2xl sm:text-3xl font-bold text-[#1A291E] tabular-nums">
            {formatNumber(metrics.avgPercentReduction, language)}%
          </p>
          <p className="text-xs text-[#6B766A]">{t.dashboard.kpiVsCurrentUse}</p>
        </div>

        <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-3.5 sm:p-5 shadow-sm space-y-1 min-w-0">
          <p className="text-xs font-medium text-[#5A675C]">{t.dashboard.kpiWarningsWeek}</p>
          <p className="font-display text-xl min-[360px]:text-2xl sm:text-3xl font-bold text-[#1A291E] tabular-nums">
            {formatNumber(metrics.reportsThisWeek, language)}
          </p>
          <p className="text-xs text-[#6B766A]">{t.dashboard.kpiLast7Days}</p>
        </div>

        <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-3.5 sm:p-5 shadow-sm space-y-1 min-w-0">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#5A675C]">
            <ShieldAlert className="w-3.5 h-3.5 text-red-600 shrink-0" />
            <span>{t.dashboard.kpiHighSeverity}</span>
          </div>
          <p className="font-display text-xl min-[360px]:text-2xl sm:text-3xl font-bold text-red-700 tabular-nums">
            {formatNumber(metrics.highSeverityReports, language)}
          </p>
          <p className="text-xs text-[#6B766A]">{t.dashboard.kpiNeedsInspection}</p>
        </div>
      </section>

      {/* 30-Day Water Savings Chart + Recent Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#152419]">
                {t.dashboard.chartTitle}
              </h2>
              <p className="text-xs text-[#5A675C]">{t.dashboard.chartSubtitle}</p>
            </div>
          </div>

          {irrigationLogs.length === 0 ? (
            <div className="rounded-2xl bg-[#F6F2E9] border border-dashed border-[#CFC2A7] p-8 text-center space-y-3">
              <p className="font-display text-base font-bold text-[#152419]">
                {t.dashboard.chartEmptyTitle}
              </p>
              <p className="text-sm text-[#5A675C] max-w-sm mx-auto">
                {t.dashboard.chartEmptyBody}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('irrigation')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F6B43] hover:bg-[#175233] text-white text-sm font-semibold cursor-pointer"
              >
                {t.dashboard.chartEmptyBtn}
              </button>
            </div>
          ) : (
            <div dir="ltr" className="w-full h-64 min-w-0" data-testid="dashboard-30day-chart">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#5A675C' }}
                    interval={5}
                    axisLine={{ stroke: '#DFD5C0' }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#5A675C' }}
                    axisLine={false}
                    tickLine={false}
                    width={48}
                  />
                  <Tooltip
                    formatter={(value) => [
                      `${formatNumber(Number(value ?? 0), language)} ${t.common.litresUnit}`,
                      t.dashboard.chartSeriesLabel,
                    ]}
                    contentStyle={{
                      backgroundColor: '#FBF9F4',
                      borderColor: '#DFD5C0',
                      borderRadius: '12px',
                      fontSize: '12px',
                      direction: isRtl ? 'rtl' : 'ltr',
                      textAlign: isRtl ? 'right' : 'left',
                    }}
                  />
                  <Bar dataKey="litresSaved" fill="#1F6B43" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        {/* Recent Alerts (Last 5) */}
        <section className="lg:col-span-5 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#152419]">
              {t.dashboard.recentAlertsTitle}
            </h2>
            {reports.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-semibold text-[#1F6B43] hover:underline cursor-pointer"
              >
                {t.dashboard.viewAllBtn}
              </button>
            )}
          </div>

          {recentReports.length === 0 ? (
            <div className="rounded-2xl bg-[#F6F2E9] border border-dashed border-[#CFC2A7] p-8 text-center space-y-3">
              <p className="font-display text-base font-bold text-[#152419]">
                {t.dashboard.alertsEmptyTitle}
              </p>
              <p className="text-sm text-[#5A675C]">{t.dashboard.alertsEmptyBody}</p>
              <button
                type="button"
                onClick={() => onNavigate('check')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F6B43] hover:bg-[#175233] text-white text-sm font-semibold cursor-pointer"
              >
                {t.dashboard.alertsEmptyBtn}
              </button>
            </div>
          ) : (
            <ul className="space-y-3">
              {recentReports.map((report) => {
                const localizedIssue = translateIssueName(report.aiIssue, language, report.issueAr);
                return (
                  <li
                    key={report.id}
                    className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-3 flex items-center gap-3"
                  >
                    {report.thumbnail ? (
                      <img
                        src={report.thumbnail}
                        alt={localizedIssue}
                        className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#DFD5C0]"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-[#EAE1CE] text-[#1F6B43] flex items-center justify-center shrink-0">
                        <Leaf className="w-6 h-6" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="font-display font-bold text-sm text-[#152419] truncate">
                          {localizedIssue}
                        </p>
                        {report.isDemo && (
                          <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-950 border border-amber-300 shrink-0">
                            {t.common.demoTag}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A675C]">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${SEVERITY_BADGE_CLASS[report.aiSeverity]}`}
                        >
                          {translateSeverityLabel(report.aiSeverity, language, 'short')}
                        </span>
                        <span>{formatLocalizedDate(report.createdAt, language)}</span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      {/* Farm & Reports Map */}
      <section className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#152419]">
              {t.dashboard.mapTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#5A675C]">{t.dashboard.mapSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#4D5B50]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-[#1F6B43] inline-block" />
              {t.dashboard.legendFarm}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#16A34A] inline-block" />
              {t.dashboard.legendLow}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#EA580C] inline-block" />
              {t.dashboard.legendMedium}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#DC2626] inline-block" />
              {t.dashboard.legendHigh}
            </span>
          </div>
        </div>

        <DashboardMap farm={farm} reports={reports} />
      </section>
    </div>
  );
}
