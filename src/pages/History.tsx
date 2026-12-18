import { useMemo, useRef, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Camera,
  Droplets,
  Leaf,
  Trash2,
  AlertCircle,
} from 'lucide-react';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { buildIrrigationHistorySeries } from '../utils/analytics';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatLocalizedDate,
  formatLocalizedIsoDate,
  formatNumber,
  getLocalizedReportAdvice,
  translateIssueName,
  translateSeverityLabel,
} from '../i18n/translations';
import type { IrrigationLog, NavTab, PalmReport, PalmSeverity } from '../types';

interface HistoryProps {
  reports: PalmReport[];
  irrigationLogs: IrrigationLog[];
  loadingData: boolean;
  onDeleteReport: (reportId: string) => Promise<void>;
  onNavigate: (tab: NavTab) => void;
}

type HistoryFilter = 'all' | 'warnings' | 'irrigation';

const SEVERITY_BADGE_CLASS: Record<PalmSeverity, string> = {
  low: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  medium: 'bg-orange-100 text-orange-900 border border-orange-300',
  high: 'bg-red-100 text-red-900 border border-red-300',
};

export function History({
  reports,
  irrigationLogs,
  loadingData,
  onDeleteReport,
  onNavigate,
}: HistoryProps) {
  const { language, isRtl, t } = useLanguage();
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deletingLockRef = useRef(false);

  const irrigationSeries = useMemo(
    () => buildIrrigationHistorySeries(irrigationLogs, language),
    [irrigationLogs, language],
  );
  const hasDemoData = useMemo(
    () => reports.some((r) => r.isDemo === true) || irrigationLogs.some((l) => l.isDemo === true),
    [reports, irrigationLogs],
  );

  const handleConfirmDelete = async (reportId: string) => {
    if (deletingLockRef.current) return;
    setDeleteError(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDeleteError(t.app.offlineError);
      return;
    }

    deletingLockRef.current = true;
    setDeletingId(reportId);
    try {
      await onDeleteReport(reportId);
      setConfirmingId(null);
    } catch (err) {
      console.error('Failed to delete report:', err);
      if (err instanceof Error && err.message === 'SESSION_EXPIRED') {
        setDeleteError(t.app.sessionExpired);
      } else {
        setDeleteError(t.history.deleteError);
      }
    } finally {
      deletingLockRef.current = false;
      setDeletingId(null);
    }
  };

  if (loadingData) {
    return <SkeletonLoader variant="history" label={t.history.loading} />;
  }

  const showWarnings = filter === 'all' || filter === 'warnings';
  const showIrrigation = filter === 'all' || filter === 'irrigation';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152419]">
              {t.history.title}
            </h1>
            {hasDemoData && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-950 border border-amber-300 whitespace-nowrap">
                {t.common.includesDemoData}
              </span>
            )}
          </div>
          <p className="text-sm sm:text-base text-[#4D5B50]">{t.history.subtitle}</p>
        </div>

        {/* Filter Tabs */}
        <div
          role="tablist"
          aria-label={t.history.tabsAria}
          className="grid grid-cols-3 sm:inline-flex w-full sm:w-auto items-center gap-1 p-1 rounded-2xl bg-[#EAE1CE] border border-[#DFD5C0]"
        >
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'all'}
            onClick={() => setFilter('all')}
            className={`min-h-[40px] px-2 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold leading-tight text-center transition-colors cursor-pointer ${
              filter === 'all'
                ? 'bg-[#1F6B43] text-white shadow-sm'
                : 'text-[#3D4A40] hover:text-[#152419]'
            }`}
          >
            {t.history.tabAll}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'warnings'}
            onClick={() => setFilter('warnings')}
            className={`min-h-[40px] px-2 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold leading-tight text-center transition-colors cursor-pointer ${
              filter === 'warnings'
                ? 'bg-[#1F6B43] text-white shadow-sm'
                : 'text-[#3D4A40] hover:text-[#152419]'
            }`}
          >
            {t.history.tabWarnings}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={filter === 'irrigation'}
            onClick={() => setFilter('irrigation')}
            className={`min-h-[40px] px-2 sm:px-4 py-1.5 rounded-xl text-xs sm:text-sm font-semibold leading-tight text-center transition-colors cursor-pointer ${
              filter === 'irrigation'
                ? 'bg-[#1F6B43] text-white shadow-sm'
                : 'text-[#3D4A40] hover:text-[#152419]'
            }`}
          >
            {t.history.tabIrrigation}
          </button>
        </div>
      </div>

      {deleteError && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 flex items-center gap-2.5"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Irrigation Comparison Chart + Logs */}
      {showIrrigation && (
        <section className="space-y-4">
          <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4 min-w-0">
            <div>
              <h2 className="font-display text-lg font-bold text-[#152419]">
                {t.history.chartTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#5A675C]">{t.history.chartSubtitle}</p>
            </div>

            {irrigationSeries.length === 0 ? (
              <div className="rounded-2xl bg-[#F6F2E9] border border-dashed border-[#CFC2A7] p-8 text-center space-y-3">
                <p className="font-display text-base font-bold text-[#152419]">
                  {t.history.chartEmptyTitle}
                </p>
                <p className="text-sm text-[#5A675C] max-w-sm mx-auto">
                  {t.history.chartEmptyBody}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('irrigation')}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F6B43] hover:bg-[#175233] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Droplets className="w-4 h-4" />
                  <span>{t.history.chartEmptyBtn}</span>
                </button>
              </div>
            ) : (
              <>
                <div dir="ltr" className="w-full h-72 min-w-0" data-testid="history-irrigation-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={irrigationSeries}
                      margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#5A675C' }}
                        axisLine={{ stroke: '#DFD5C0' }}
                        tickLine={false}
                      />
                      <YAxis
                        yAxisId="daily"
                        tick={{ fontSize: 11, fill: '#5A675C' }}
                        axisLine={false}
                        tickLine={false}
                        width={52}
                      />
                      <YAxis
                        yAxisId="cumulative"
                        orientation="right"
                        tick={{ fontSize: 11, fill: '#175233' }}
                        axisLine={false}
                        tickLine={false}
                        width={56}
                      />
                      <Tooltip
                        formatter={(value, name) => [
                          `${formatNumber(Number(value ?? 0), language)} ${t.common.litresUnit}`,
                          String(name),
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
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar
                        yAxisId="daily"
                        dataKey="currentLitres"
                        name={t.history.seriesCurrent}
                        fill="#C28D38"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        yAxisId="daily"
                        dataKey="recommendedLitres"
                        name={t.history.seriesRecommended}
                        fill="#1F6B43"
                        radius={[6, 6, 0, 0]}
                      />
                      <Line
                        yAxisId="cumulative"
                        type="monotone"
                        dataKey="cumulativeLitresSaved"
                        name={t.history.seriesCumulative}
                        stroke="#113D26"
                        strokeWidth={2.5}
                        dot={{ r: 3, fill: '#113D26' }}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>

                {/* Irrigation Logs List */}
                <div className="space-y-2.5 pt-2">
                  <h3 className="font-display text-base font-bold text-[#152419]">
                    {t.history.savedLogsTitle}
                  </h3>
                  <div className="space-y-2.5">
                    {irrigationLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="font-display font-bold text-base text-[#152419] tabular-nums">
                              {formatLocalizedIsoDate(log.date, language)}
                            </p>
                            {log.isDemo && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-950 border border-amber-300">
                                {t.common.demoTag}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#5A675C] tabular-nums">
                            {t.history.et0Value(log.et0Mm)}
                          </p>
                        </div>

                        <div className="grid grid-cols-3 gap-2 sm:gap-4 text-xs sm:text-sm tabular-nums">
                          <div className="min-w-0">
                            <p className="text-[#6B766A] text-[11px] sm:text-xs truncate">
                              {t.history.colRecommended}
                            </p>
                            <p className="font-semibold text-[#175233] break-words">
                              {formatNumber(Math.round(log.recommendedLitres), language)}{' '}
                              {t.common.litresUnit}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[#6B766A] text-[11px] sm:text-xs truncate">
                              {t.history.colCurrent}
                            </p>
                            <p className="font-semibold text-[#1A291E] break-words">
                              {formatNumber(Math.round(log.currentLitres), language)}{' '}
                              {t.common.litresUnit}
                            </p>
                          </div>
                          <div className="min-w-0">
                            <p className="text-[#6B766A] text-[11px] sm:text-xs truncate">
                              {t.history.colSaved}
                            </p>
                            <p className="font-bold text-[#1F6B43] break-words">
                              {formatNumber(Math.round(Math.max(0, log.litresSaved)), language)}{' '}
                              {t.common.litresUnit}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* Early-Warning Reports Timeline */}
      {showWarnings && (
        <section className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#152419]">
              {t.history.reportsTitle}
            </h2>
            <span className="text-xs font-medium text-[#5A675C] tabular-nums">
              {t.history.reportsCount(reports.length)}
            </span>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-2xl bg-[#F6F2E9] border border-dashed border-[#CFC2A7] p-8 text-center space-y-3">
              <p className="font-display text-base font-bold text-[#152419]">
                {t.history.reportsEmptyTitle}
              </p>
              <p className="text-sm text-[#5A675C] max-w-sm mx-auto">
                {t.history.reportsEmptyBody}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('check')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1F6B43] hover:bg-[#175233] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>{t.history.reportsEmptyBtn}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => {
                const localizedIssue = translateIssueName(report.aiIssue, language, report.issueAr);
                const localizedAdvice = getLocalizedReportAdvice(report, language);
                const useArabicObs =
                  language === 'ar' &&
                  Array.isArray(report.observationsAr) &&
                  report.observationsAr.length > 0;
                const observationsList = useArabicObs
                  ? report.observationsAr!
                  : (report.observations ?? []);
                const useArabicCauses =
                  language === 'ar' &&
                  Array.isArray(report.possibleCausesAr) &&
                  report.possibleCausesAr.length > 0;
                const possibleCausesList = useArabicCauses
                  ? report.possibleCausesAr!
                  : (report.possibleCauses ?? []);
                const useArabicActions =
                  language === 'ar' &&
                  Array.isArray(report.recommendedActionsAr) &&
                  report.recommendedActionsAr.length > 0;
                const recommendedActionsList = useArabicActions
                  ? report.recommendedActionsAr!
                  : (report.recommendedActions ?? []);
                const isConfirming = confirmingId === report.id;
                const isDeleting = deletingId === report.id;

                return (
                  <article
                    key={report.id}
                    className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-4 space-y-3"
                  >
                    <div className="flex items-start gap-3.5">
                      {report.thumbnail ? (
                        <img
                          src={report.thumbnail}
                          alt={localizedIssue}
                          className="w-20 h-20 rounded-xl object-cover shrink-0 border border-[#DFD5C0]"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-xl bg-[#EAE1CE] text-[#1F6B43] flex items-center justify-center shrink-0">
                          <Leaf className="w-7 h-7" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display font-bold text-base text-[#152419]">
                              {localizedIssue}
                            </h3>
                            {report.isDemo && (
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 text-amber-950 border border-amber-300">
                                {t.common.demoTag}
                              </span>
                            )}
                          </div>
                          <span className="text-xs font-medium text-[#5A675C]">
                            {formatLocalizedDate(report.createdAt, language)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${SEVERITY_BADGE_CLASS[report.aiSeverity]}`}
                          >
                            {translateSeverityLabel(report.aiSeverity, language, 'full')}
                          </span>
                          <span className="text-xs font-semibold text-[#1A291E] tabular-nums">
                            {t.history.confidenceLabel(report.aiConfidence)}
                          </span>
                        </div>

                        {report.needsExpert && (
                          <p className="text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5">
                            {t.history.expertNotice}
                          </p>
                        )}

                        {localizedAdvice && (
                          <p
                            dir={language === 'ar' ? 'rtl' : 'ltr'}
                            lang={language}
                            className="text-sm text-[#354338] leading-relaxed whitespace-pre-line"
                          >
                            {localizedAdvice}
                          </p>
                        )}

                        {(observationsList.length > 0 ||
                          possibleCausesList.length > 0 ||
                          recommendedActionsList.length > 0) && (
                          <div className="pt-2 space-y-2.5 text-xs sm:text-sm text-[#354338]">
                            {observationsList.length > 0 && (
                              <div className="space-y-1">
                                <h4 className="font-display font-bold text-xs text-[#152419]">
                                  {t.check.observationsTitle}
                                </h4>
                                <ul
                                  dir={useArabicObs ? 'rtl' : 'ltr'}
                                  lang={useArabicObs ? 'ar' : 'en'}
                                  className="list-disc ps-5 space-y-0.5 text-[#425045]"
                                >
                                  {observationsList.map((obs, idx) => (
                                    <li key={idx}>{obs}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {possibleCausesList.length > 0 && (
                              <div className="space-y-1">
                                <h4 className="font-display font-bold text-xs text-[#152419]">
                                  {t.check.possibleCausesTitle}
                                </h4>
                                <ul
                                  dir={useArabicCauses ? 'rtl' : 'ltr'}
                                  lang={useArabicCauses ? 'ar' : 'en'}
                                  className="list-disc ps-5 space-y-0.5 text-[#425045]"
                                >
                                  {possibleCausesList.map((cause, idx) => (
                                    <li key={idx}>{cause}</li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {recommendedActionsList.length > 0 && (
                              <div className="space-y-1">
                                <h4 className="font-display font-bold text-xs text-[#152419]">
                                  {t.check.recommendedActionsTitle}
                                </h4>
                                <ul
                                  dir={useArabicActions ? 'rtl' : 'ltr'}
                                  lang={useArabicActions ? 'ar' : 'en'}
                                  className="list-disc ps-5 space-y-0.5 text-[#425045]"
                                >
                                  {recommendedActionsList.map((action, idx) => (
                                    <li key={idx}>{action}</li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E3D9C4]">
                      {isConfirming ? (
                        <>
                          <span className="text-xs text-[#5A675C] me-auto">
                            {t.history.confirmDeletePrompt}
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(null)}
                            disabled={isDeleting}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#D8CCB4] text-xs font-semibold text-[#1A291E] hover:bg-[#EAE1CE] cursor-pointer"
                          >
                            {t.history.cancelBtn}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleConfirmDelete(report.id)}
                            disabled={isDeleting}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
                          >
                            {isDeleting ? t.history.deletingBtn : t.history.confirmDeleteBtn}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmingId(report.id)}
                          aria-label={t.history.deleteAria(localizedIssue)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white border border-[#D8CCB4] hover:border-red-300 hover:bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.history.deleteBtn}</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
