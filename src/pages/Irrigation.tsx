import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  CloudRain,
  Droplets,
  RefreshCw,
  Sun,
  Thermometer,
  Wind,
  AlertCircle,
  LogIn,
} from 'lucide-react';
import { fetchWithAuth } from '../firebase';
import { NetworkRequestError, SessionExpiredError } from '../utils/authFetch';
import { SkeletonLoader } from '../components/SkeletonLoader';
import {
  calculateForecastRecommendations,
  calculateIrrigationRecommendation,
} from '../utils/irrigation';
import { useLanguage } from '../i18n/LanguageContext';
import {
  formatLocalizedIsoDate,
  formatNumber,
  translateIrrigationType,
  translateServerError,
  type Language,
} from '../i18n/translations';
import type { Farm, IrrigationLogInput, WeatherResponse } from '../types';

interface IrrigationProps {
  farm: Farm | null;
  loadingFarm: boolean;
  onGoToFarm: () => void;
  onSaveLog: (input: IrrigationLogInput) => Promise<{ updated: boolean }>;
  onSignInAgain: () => Promise<boolean>;
}

function formatDayLabel(
  isoDate: string,
  index: number,
  language: Language,
  todayLabel: string,
  tomorrowLabel: string,
): string {
  if (index === 0) return todayLabel;
  if (index === 1) return tomorrowLabel;
  return formatLocalizedIsoDate(isoDate, language, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

function getLocalIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function Irrigation({
  farm,
  loadingFarm,
  onGoToFarm,
  onSaveLog,
  onSignInAgain,
}: IrrigationProps) {
  const { language, t } = useLanguage();
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loadingWeather, setLoadingWeather] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [weatherSessionExpired, setWeatherSessionExpired] = useState(false);

  const [savingLog, setSavingLog] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSessionExpired, setSaveSessionExpired] = useState(false);
  const [signingInAgain, setSigningInAgain] = useState(false);

  const isMountedRef = useRef(true);
  const weatherAbortRef = useRef<AbortController | null>(null);
  const weatherReqVersionRef = useRef(0);
  const saveLockRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      weatherAbortRef.current?.abort();
    };
  }, []);

  const fetchWeather = useCallback(async () => {
    if (!farm) return;

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setWeatherSessionExpired(false);
      setWeatherError(t.app.offlineError);
      setLoadingWeather(false);
      return;
    }

    const requestVersion = ++weatherReqVersionRef.current;
    weatherAbortRef.current?.abort();
    const controller = new AbortController();
    weatherAbortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 12_000);

    setLoadingWeather(true);
    setWeatherError(null);
    setWeatherSessionExpired(false);

    try {
      const url = `/api/weather?lat=${encodeURIComponent(farm.latitude)}&lon=${encodeURIComponent(farm.longitude)}`;
      const response = await fetchWithAuth(url, {
        signal: controller.signal,
      });

      if (!isMountedRef.current || weatherReqVersionRef.current !== requestVersion) {
        return;
      }

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        if (!response.ok) {
          throw new Error(t.irrigationPage.weatherLoadErrorFallback);
        }
        throw new Error(t.irrigationPage.weatherParseError);
      }

      if (!response.ok) {
        const rawMsg =
          payload && typeof payload === 'object' && 'error' in payload
            ? String((payload as { error: unknown }).error)
            : '';
        throw new Error(
          translateServerError(rawMsg, language, t.irrigationPage.weatherLoadErrorFallback),
        );
      }

      if (!isMountedRef.current || weatherReqVersionRef.current !== requestVersion) {
        return;
      }

      setWeather(payload as WeatherResponse);
    } catch (err) {
      if (!isMountedRef.current || weatherReqVersionRef.current !== requestVersion) {
        return;
      }
      if (
        err instanceof SessionExpiredError ||
        (err instanceof Error && err.message === 'SESSION_EXPIRED')
      ) {
        setWeatherSessionExpired(true);
        setWeatherError(t.app.sessionExpired);
      } else if (
        err instanceof NetworkRequestError ||
        (err instanceof Error && err.name === 'AbortError' && timedOut)
      ) {
        setWeatherError(t.irrigationPage.weatherLoadErrorFallback);
      } else if (err instanceof Error && err.name === 'AbortError') {
        return;
      } else {
        setWeatherError(
          err instanceof Error && err.message
            ? err.message
            : t.irrigationPage.weatherLoadErrorFallback,
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (isMountedRef.current && weatherReqVersionRef.current === requestVersion) {
        setLoadingWeather(false);
      }
    }
  }, [farm, language, t]);

  useEffect(() => {
    if (farm) {
      void fetchWeather();
    } else {
      weatherAbortRef.current?.abort();
      setWeather(null);
      setWeatherError(null);
      setWeatherSessionExpired(false);
    }
  }, [farm, fetchWeather]);

  const handleSignInClick = async () => {
    setSigningInAgain(true);
    const ok = await onSignInAgain();
    if (!isMountedRef.current) return;
    setSigningInAgain(false);
    if (ok) {
      setWeatherSessionExpired(false);
      setSaveSessionExpired(false);
      setSaveError(null);
      setWeatherError(null);
      void fetchWeather();
    }
  };

  const todayCalculation = useMemo(() => {
    if (!farm || !weather) return null;
    const todayEt0 = weather.forecast[0]?.et0Mm ?? weather.current.et0Mm;
    return calculateIrrigationRecommendation({
      et0Mm: todayEt0,
      treeCount: farm.treeCount,
      irrigationType: farm.irrigationType,
      currentDailyLitres: farm.currentDailyLitres,
    });
  }, [farm, weather]);

  const forecastList = useMemo(() => {
    if (!farm || !weather) return [];
    return calculateForecastRecommendations(weather.forecast, {
      treeCount: farm.treeCount,
      irrigationType: farm.irrigationType,
      currentDailyLitres: farm.currentDailyLitres,
    });
  }, [farm, weather]);

  const handleSaveToday = async () => {
    if (saveLockRef.current || !farm || !weather || !todayCalculation) return;

    setSaveSuccess(null);
    setSaveError(null);
    setSaveSessionExpired(false);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSaveError(t.app.offlineError);
      return;
    }

    saveLockRef.current = true;
    setSavingLog(true);

    const logDate = weather.forecast[0]?.date || getLocalIsoDate();

    try {
      const { updated } = await onSaveLog({
        farmId: farm.id,
        date: logDate,
        et0Mm: todayCalculation.et0Mm,
        recommendedLitres: todayCalculation.recommendedLitres,
        currentLitres: todayCalculation.currentLitres,
        litresSaved: todayCalculation.litresSaved,
      });

      if (!isMountedRef.current) return;
      const localizedDate = formatLocalizedIsoDate(logDate, language);
      setSaveSuccess(
        updated
          ? t.irrigationPage.saveUpdated(localizedDate)
          : t.irrigationPage.saveCreated(localizedDate),
      );
    } catch (err) {
      console.error('Failed to save irrigation log:', err);
      if (!isMountedRef.current) return;
      if (
        err instanceof SessionExpiredError ||
        (err instanceof Error && err.message === 'SESSION_EXPIRED')
      ) {
        setSaveSessionExpired(true);
        setSaveError(t.app.sessionExpired);
      } else {
        setSaveError(t.irrigationPage.saveError);
      }
    } finally {
      saveLockRef.current = false;
      if (isMountedRef.current) {
        setSavingLog(false);
      }
    }
  };

  if (loadingFarm) {
    return <SkeletonLoader variant="irrigation" label={t.irrigationPage.loadingProfile} />;
  }

  if (!farm) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152419]">
            {t.irrigationPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4D5B50]">
            {t.irrigationPage.setupSubtitle}
          </p>
        </div>

        <div
          role="alert"
          className="bg-[#FBF9F4] rounded-3xl border border-amber-300 p-6 sm:p-8 shadow-sm max-w-xl space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-[#152419]">
            {t.irrigationPage.setupFarmTitle}
          </h2>
          <p className="text-sm text-[#4D5B50] leading-relaxed">
            {t.irrigationPage.setupFarmBody}
          </p>
          <button
            type="button"
            onClick={onGoToFarm}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <span>{t.irrigationPage.goToFarm}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      </div>
    );
  }

  const todayWeather = weather?.forecast[0];
  const isUsingLessThanRecommended =
    todayCalculation !== null &&
    todayCalculation.currentLitres < todayCalculation.recommendedLitres;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152419]">
            {t.irrigationPage.title}
          </h1>
          <p className="text-sm sm:text-base text-[#4D5B50]">
            {t.irrigationPage.farmSummary(
              farm.name,
              farm.treeCount,
              translateIrrigationType(farm.irrigationType, language),
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchWeather()}
          disabled={loadingWeather}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EAE1CE] hover:bg-[#DFD2B6] disabled:opacity-60 text-[#175233] font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loadingWeather ? 'animate-spin' : ''}`} />
          <span>{t.irrigationPage.refreshWeather}</span>
        </button>
      </div>

      {loadingWeather && !weather && (
        <SkeletonLoader variant="weather" label={t.irrigationPage.loadingWeather} />
      )}

      {weatherError && (
        <div
          role="alert"
          className="rounded-3xl bg-red-50 border border-red-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3 text-red-800">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              {!weatherSessionExpired && (
                <p className="font-semibold text-sm">{t.irrigationPage.weatherLoadErrorTitle}</p>
              )}
              <p className="text-sm font-medium">{weatherError}</p>
            </div>
          </div>
          {weatherSessionExpired ? (
            <button
              type="button"
              onClick={() => void handleSignInClick()}
              disabled={signingInAgain}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>
                {signingInAgain ? t.login.signingInButton : t.app.signInAgainButton}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void fetchWeather()}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{t.irrigationPage.retryButton}</span>
            </button>
          )}
        </div>
      )}

      {weather && todayWeather && todayCalculation && (
        <>
          {/* Three Big Numbers + Percentage Reduction */}
          <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-4 sm:p-5 shadow-sm space-y-1.5 min-w-0">
              <p className="text-xs font-medium text-[#5A675C]">
                {t.irrigationPage.recommendedPerDay}
              </p>
              <p className="font-display text-2xl min-[360px]:text-3xl sm:text-4xl font-bold text-[#175233] tabular-nums break-words">
                {formatNumber(Math.round(todayCalculation.recommendedLitres), language)}{' '}
                {t.common.litresUnit}
              </p>
              <p className="text-xs text-[#5A675C] tabular-nums">
                {t.irrigationPage.perTreeLine(
                  formatNumber(todayCalculation.litresPerTree, language),
                )}
              </p>
            </div>

            <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-4 sm:p-5 shadow-sm space-y-1.5 min-w-0">
              <p className="text-xs font-medium text-[#5A675C]">
                {t.irrigationPage.currentDailyUse}
              </p>
              <p className="font-display text-2xl min-[360px]:text-3xl sm:text-4xl font-bold text-[#1A291E] tabular-nums break-words">
                {formatNumber(Math.round(todayCalculation.currentLitres), language)}{' '}
                {t.common.litresUnit}
              </p>
              <p className="text-xs text-[#5A675C]">{t.irrigationPage.fromMyFarmBaseline}</p>
            </div>

            {isUsingLessThanRecommended ? (
              <div className="bg-amber-50 rounded-3xl border border-amber-300 p-4 sm:p-5 shadow-sm space-y-1.5 min-w-0">
                <p className="text-xs font-semibold text-amber-900">
                  {t.irrigationPage.waterBalanceTitle}
                </p>
                <p className="text-sm font-semibold text-amber-950 leading-relaxed pt-1">
                  {t.irrigationPage.waterBalanceNotice}
                </p>
              </div>
            ) : (
              <div className="bg-[#1F6B43] rounded-3xl border border-[#175233] p-4 sm:p-5 shadow-sm text-white space-y-1.5 min-w-0">
                <p className="text-xs font-medium text-emerald-100">
                  {t.irrigationPage.litresSavedPerDay}
                </p>
                <p className="font-display text-2xl min-[360px]:text-3xl sm:text-4xl font-bold tabular-nums break-words">
                  {formatNumber(Math.round(todayCalculation.litresSaved), language)}{' '}
                  {t.common.litresUnit}
                </p>
                <p className="text-xs font-semibold text-emerald-100 tabular-nums">
                  {t.irrigationPage.percentReductionLine(todayCalculation.percentSaved)}
                </p>
              </div>
            )}
          </section>

          {/* Weather Card + Save CTA */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-5 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-[#152419]">
                  {t.irrigationPage.todaysWeatherTitle}
                </h2>
                <span className="text-xs text-[#5A675C] tabular-nums">
                  {formatLocalizedIsoDate(todayWeather.date, language)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#5A675C]">
                    <Thermometer className="w-4 h-4 text-[#B76E22]" />
                    <span>{t.irrigationPage.maxTemp}</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#1A291E] tabular-nums">
                    {todayWeather.tempMaxC} {t.common.celsiusUnit}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#5A675C]">
                    <Wind className="w-4 h-4 text-[#1F6B43]" />
                    <span>{t.irrigationPage.windSpeed}</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#1A291E] tabular-nums">
                    {todayWeather.windSpeedMaxKmh} {t.common.kmhUnit}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#5A675C]">
                    <CloudRain className="w-4 h-4 text-[#2B6CB0]" />
                    <span>{t.irrigationPage.rainfall}</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#1A291E] tabular-nums">
                    {todayWeather.precipitationMm} {t.common.mmUnit}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-[#5A675C]">
                    <Sun className="w-4 h-4 text-[#C28D38]" />
                    <span>{t.irrigationPage.et0Label}</span>
                  </div>
                  <p className="font-display text-xl font-bold text-[#1A291E] tabular-nums">
                    {todayWeather.et0Mm} {t.common.mmDayUnit}
                  </p>
                </div>
              </div>

              <div className="pt-1 space-y-3">
                <button
                  type="button"
                  onClick={() => void handleSaveToday()}
                  disabled={savingLog}
                  className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <BookmarkCheck className="w-5 h-5" />
                  <span>
                    {savingLog ? t.irrigationPage.savingButton : t.irrigationPage.saveTodaysAdvice}
                  </span>
                </button>

                {saveSuccess && (
                  <div
                    role="status"
                    className="rounded-2xl bg-[#1F6B43]/10 border border-[#1F6B43]/30 px-4 py-3 text-xs sm:text-sm text-[#154A2E] flex items-center gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-[#1F6B43] shrink-0" />
                    <span className="font-medium">{saveSuccess}</span>
                  </div>
                )}

                {saveError && (
                  <div
                    role="alert"
                    className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{saveError}</span>
                    </div>
                    {saveSessionExpired && (
                      <button
                        type="button"
                        onClick={() => void handleSignInClick()}
                        disabled={signingInAgain}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {signingInAgain ? t.login.signingInButton : t.app.signInAgainButton}
                        </span>
                      </button>
                    )}
                  </div>
                )}

                <p className="text-xs text-[#5E6B60] pt-1">
                  {t.irrigationPage.estimateDisclaimer}
                </p>
              </div>
            </section>

            {/* 3-Day Forecast */}
            <section className="lg:col-span-7 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[#152419]">
                  {t.irrigationPage.forecastTitle}
                </h2>
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#1F6B43]">
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span>{t.irrigationPage.forecastBadge}</span>
                </div>
              </div>

              <div className="space-y-3">
                {forecastList.map((day, index) => (
                  <div
                    key={day.date}
                    className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-display font-bold text-base text-[#152419]">
                        {formatDayLabel(
                          day.date,
                          index,
                          language,
                          t.irrigationPage.today,
                          t.irrigationPage.tomorrow,
                        )}
                        <span className="text-xs font-normal text-[#5A675C] ms-2 tabular-nums">
                          {formatLocalizedIsoDate(day.date, language)}
                        </span>
                      </p>
                      <p className="text-xs text-[#566358] tabular-nums">
                        {t.irrigationPage.forecastMetaLine(
                          day.et0Mm,
                          day.tempMaxC,
                          day.windSpeedMaxKmh,
                          day.precipitationMm,
                        )}
                      </p>
                    </div>

                    <div className="sm:text-end shrink-0">
                      <p className="font-display text-xl font-bold text-[#175233] tabular-nums">
                        {formatNumber(Math.round(day.recommendedLitres), language)}{' '}
                        {t.common.litresUnit}
                      </p>
                      <p className="text-xs text-[#5A675C] tabular-nums">
                        {formatNumber(day.litresPerTree, language)} {t.common.litresPerTreeUnit}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
}
