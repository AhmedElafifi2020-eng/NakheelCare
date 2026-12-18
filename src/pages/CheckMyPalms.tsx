import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Upload,
  Sparkles,
  AlertCircle,
  ShieldAlert,
  CheckCircle2,
  MapPin,
  ArrowRight,
  Trash2,
  LogIn,
} from 'lucide-react';
import { auth, fetchWithAuth } from '../firebase';
import { NetworkRequestError, SessionExpiredError } from '../utils/authFetch';
import { SkeletonLoader } from '../components/SkeletonLoader';
import {
  ALLOWED_CLIENT_IMAGE_MIMES,
  ImageProcessingError,
  MAX_IMAGE_FILE_BYTES,
  preparePalmImages,
  validateImageFile,
} from '../utils/image';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateIssueName,
  translateServerError,
  translateSeverityLabel,
  translateSymptom,
} from '../i18n/translations';
import type { Farm, PalmAnalysisResult, PalmReportInput, PalmSeverity } from '../types';

interface CheckMyPalmsProps {
  farm: Farm | null;
  loadingFarm: boolean;
  onGoToFarm: () => void;
  onSaveReport: (input: PalmReportInput) => Promise<void>;
  onSignInAgain: () => Promise<boolean>;
}

const SYMPTOM_OPTIONS = [
  'wilting or drooping fronds',
  'yellowing fronds',
  'oozing brown liquid',
  'chewed fibre or sawdust',
  'holes in the trunk',
  'collapsed crown',
  'dried tips',
] as const;

const SEVERITY_CONTAINER_CLASS: Record<PalmSeverity, string> = {
  low: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  medium: 'bg-orange-100 text-orange-900 border border-orange-300',
  high: 'bg-red-100 text-red-900 border border-red-300',
};

function getQuickGpsCoordinates(
  fallbackLat: number,
  fallbackLon: number,
): Promise<{ latitude: number; longitude: number; source: 'gps' | 'farm' }> {
  if (!navigator.geolocation) {
    return Promise.resolve({
      latitude: fallbackLat,
      longitude: fallbackLon,
      source: 'farm',
    });
  }

  return new Promise((resolve) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          latitude: Number(pos.coords.latitude.toFixed(6)),
          longitude: Number(pos.coords.longitude.toFixed(6)),
          source: 'gps',
        });
      },
      () => {
        resolve({
          latitude: fallbackLat,
          longitude: fallbackLon,
          source: 'farm',
        });
      },
      { enableHighAccuracy: true, timeout: 3500, maximumAge: 60000 },
    );
  });
}

export function CheckMyPalms({
  farm,
  loadingFarm,
  onGoToFarm,
  onSaveReport,
  onSignInAgain,
}: CheckMyPalmsProps) {
  const { language, t } = useLanguage();
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [useGpsIfAllowed, setUseGpsIfAllowed] = useState(true);

  const [analyzing, setAnalyzing] = useState(false);
  const [takingLonger, setTakingLonger] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);
  const [signingInAgain, setSigningInAgain] = useState(false);
  const [result, setResult] = useState<PalmAnalysisResult | null>(null);
  const [savedNoticeKey, setSavedNoticeKey] = useState<
    'noticeUnclearNotSaved' | 'noticeSavedGps' | 'noticeSavedFarmPin' | 'noticeSaveFailed' | null
  >(null);

  const isMountedRef = useRef(true);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const analyzingLockRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      analyzeAbortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileChosen = (file: File | undefined) => {
    setErrorMsg(null);
    setSessionExpired(false);
    setResult(null);
    setSavedNoticeKey(null);

    if (!file) return;

    const validationError = validateImageFile(file);
    if (validationError) {
      const normalizedType = (file.type || '').trim().toLowerCase();
      if (!normalizedType || !ALLOWED_CLIENT_IMAGE_MIMES.has(normalizedType)) {
        setErrorMsg(t.check.errInvalidImageType);
      } else if (file.size <= 0) {
        setErrorMsg(t.check.errDecodeImage);
      } else if (file.size > MAX_IMAGE_FILE_BYTES) {
        setErrorMsg(t.check.errImageTooLarge);
      } else {
        setErrorMsg(validationError);
      }
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const nextUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(nextUrl);
  };

  const handleClearPhoto = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    setResult(null);
    setSavedNoticeKey(null);
    setErrorMsg(null);
    setSessionExpired(false);
    if (cameraInputRef.current) cameraInputRef.current.value = '';
    if (uploadInputRef.current) uploadInputRef.current.value = '';
  };

  const handleSignInClick = async () => {
    setSigningInAgain(true);
    const ok = await onSignInAgain();
    if (!isMountedRef.current) return;
    setSigningInAgain(false);
    if (ok) {
      setSessionExpired(false);
      setErrorMsg(null);
    }
  };

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((item) => item !== symptom)
        : [...prev, symptom],
    );
  };

  const handleAnalyse = async () => {
    if (analyzingLockRef.current) return;
    setErrorMsg(null);
    setSessionExpired(false);
    setSavedNoticeKey(null);

    if (!farm) {
      setErrorMsg(t.check.errSetupFarmFirst);
      return;
    }

    if (!selectedFile) {
      setErrorMsg(t.check.errSelectPhotoFirst);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMsg(t.check.errOffline);
      return;
    }

    analyzingLockRef.current = true;
    setAnalyzing(true);
    setTakingLonger(false);
    setResult(null);

    analyzeAbortRef.current?.abort();
    const controller = new AbortController();
    analyzeAbortRef.current = controller;
    let timedOut = false;
    const slowNoticeTimerId = window.setTimeout(() => {
      if (isMountedRef.current) {
        setTakingLonger(true);
      }
    }, 10_000);
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 120_000);

    try {
      const { analysisDataUrl, thumbnailDataUrl } = await preparePalmImages(selectedFile);
      const bodyPayload = JSON.stringify({
        imageBase64: analysisDataUrl,
        mimeType: 'image/jpeg',
        symptoms: selectedSymptoms,
      });

      const response = await fetchWithAuth('/api/analyze-palm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyPayload,
        signal: controller.signal,
      });

      if (!isMountedRef.current) return;

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        if (!response.ok) {
          throw new Error(t.check.errAnalysisFailed);
        }
        throw new Error(t.check.errUnreadableAi);
      }

      if (!response.ok) {
        const rawServerErr =
          payload && typeof payload === 'object' && 'error' in payload
            ? String((payload as { error: unknown }).error)
            : '';
        throw new Error(
          translateServerError(rawServerErr, language, t.check.errAnalysisFailed),
        );
      }

      const parsed = payload as PalmAnalysisResult;
      if (
        !parsed ||
        typeof parsed.issue !== 'string' ||
        typeof parsed.confidencePercent !== 'number' ||
        !['low', 'medium', 'high'].includes(parsed.severity)
      ) {
        throw new Error(t.check.errIncompleteAi);
      }

      if (!isMountedRef.current) return;
      setResult(parsed);

      if (parsed.issue.trim().toLowerCase() === 'unclear') {
        setSavedNoticeKey('noticeUnclearNotSaved');
      } else {
        const coords = useGpsIfAllowed
          ? await getQuickGpsCoordinates(farm.latitude, farm.longitude)
          : { latitude: farm.latitude, longitude: farm.longitude, source: 'farm' as const };

        if (!isMountedRef.current || !auth.currentUser) {
          return;
        }

        try {
          await onSaveReport({
            farmId: farm.id,
            thumbnail: thumbnailDataUrl,
            symptoms: selectedSymptoms,
            aiIssue: parsed.issue,
            issueAr: parsed.issue_ar,
            aiSeverity: parsed.severity,
            aiConfidence: parsed.confidencePercent,
            aiAdvice: parsed.advice_en,
            adviceAr: parsed.advice_ar,
            needsExpert: parsed.needs_expert,
            observations: parsed.observations,
            observationsAr: parsed.observations_ar,
            possibleCauses: parsed.possible_causes,
            possibleCausesAr: parsed.possible_causes_ar,
            recommendedActions: parsed.recommended_actions,
            recommendedActionsAr: parsed.recommended_actions_ar,
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
          if (isMountedRef.current) {
            setSavedNoticeKey(coords.source === 'gps' ? 'noticeSavedGps' : 'noticeSavedFarmPin');
          }
        } catch (saveErr) {
          console.error('Failed to save report to Firestore:', saveErr);
          if (isMountedRef.current) {
            if (saveErr instanceof SessionExpiredError || (saveErr instanceof Error && saveErr.message === 'SESSION_EXPIRED')) {
              setSessionExpired(true);
              setErrorMsg(t.app.sessionExpired);
            } else {
              setSavedNoticeKey('noticeSaveFailed');
            }
          }
        }
      }
    } catch (err) {
      if (!isMountedRef.current) return;
      if (err instanceof ImageProcessingError) {
        setErrorMsg(t.check[err.code]);
      } else if (
        err instanceof SessionExpiredError ||
        (err instanceof Error && err.message === 'SESSION_EXPIRED')
      ) {
        setSessionExpired(true);
        setErrorMsg(t.app.sessionExpired);
      } else if (err instanceof NetworkRequestError) {
        setErrorMsg(t.check.errNetworkReach);
      } else if (err instanceof Error && err.name === 'AbortError' && timedOut) {
        setErrorMsg(t.check.errTimeout);
      } else if (err instanceof Error && err.name === 'AbortError') {
        return;
      } else {
        setErrorMsg(
          err instanceof Error && err.message ? err.message : t.check.errUnableToAnalyse,
        );
      }
    } finally {
      window.clearTimeout(slowNoticeTimerId);
      window.clearTimeout(timeoutId);
      analyzingLockRef.current = false;
      if (isMountedRef.current) {
        setAnalyzing(false);
        setTakingLonger(false);
      }
    }
  };

  if (loadingFarm) {
    return <SkeletonLoader variant="check" label={t.check.loadingProfile} />;
  }

  const severityContainerClass = result ? SEVERITY_CONTAINER_CLASS[result.severity] : null;
  const localizedAdvice = result
    ? language === 'ar'
      ? result.advice_ar || result.advice_en
      : result.advice_en
    : '';
  const useArabicObservations =
    language === 'ar' && Boolean(result?.observations_ar && result.observations_ar.length > 0);
  const displayedObservations = result
    ? useArabicObservations
      ? result.observations_ar
      : result.observations
    : [];
  const useArabicCauses =
    language === 'ar' &&
    Boolean(result?.possible_causes_ar && result.possible_causes_ar.length > 0);
  const displayedPossibleCauses = result
    ? useArabicCauses
      ? result.possible_causes_ar
      : result.possible_causes
    : [];
  const useArabicActions =
    language === 'ar' &&
    Boolean(result?.recommended_actions_ar && result.recommended_actions_ar.length > 0);
  const displayedRecommendedActions = result
    ? useArabicActions
      ? result.recommended_actions_ar
      : result.recommended_actions
    : [];

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152419] text-balance">
          {t.check.title}
        </h1>
        <p className="text-sm sm:text-base text-[#4D5B50]">{t.check.subtitle}</p>
      </div>

      {!farm && (
        <div
          role="alert"
          className="rounded-3xl bg-amber-50 border border-amber-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-amber-950">
              {t.check.setupFarmTitle}
            </h2>
            <p className="text-sm text-amber-900">{t.check.setupFarmBody}</p>
          </div>
          <button
            type="button"
            onClick={onGoToFarm}
            className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
          >
            <span>{t.check.goToFarm}</span>
            <ArrowRight className="w-4 h-4 rtl:rotate-180" />
          </button>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3.5 text-sm text-red-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          {sessionExpired && (
            <button
              type="button"
              onClick={() => void handleSignInClick()}
              disabled={signingInAgain}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>
                {signingInAgain ? t.login.signingInButton : t.app.signInAgainButton}
              </span>
            </button>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Photo + Symptoms + Analyse CTA */}
        <section className="lg:col-span-6 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[#152419]">
              {t.check.step1Title}
            </h2>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              aria-label={t.check.takePhotoCameraAria}
              onChange={(e) => handleFileChosen(e.target.files?.[0])}
              className="hidden"
            />
            <input
              ref={uploadInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={t.check.uploadImageAria}
              onChange={(e) => handleFileChosen(e.target.files?.[0])}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="min-h-[52px] px-2.5 sm:px-4 py-3 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] text-white font-semibold text-[13px] sm:text-base flex items-center justify-center gap-1.5 sm:gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Camera className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="truncate">{t.check.takePhotoButton}</span>
              </button>
              <button
                type="button"
                onClick={() => uploadInputRef.current?.click()}
                className="min-h-[52px] px-2.5 sm:px-4 py-3 rounded-2xl bg-[#EAE1CE] hover:bg-[#DFD2B6] active:scale-[0.99] text-[#175233] font-semibold text-[13px] sm:text-base flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer"
              >
                <Upload className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                <span className="truncate">{t.check.uploadImageButton}</span>
              </button>
            </div>

            {previewUrl ? (
              <div className="relative rounded-2xl overflow-hidden border border-[#DFD5C0] bg-[#EAE1CE]">
                <img
                  src={previewUrl}
                  alt={t.check.previewAlt}
                  className="w-full max-h-72 object-cover"
                />
                <button
                  type="button"
                  onClick={handleClearPhoto}
                  aria-label={t.check.removePhotoAria}
                  className="absolute top-3 end-3 min-h-[40px] min-w-[40px] px-3 py-2 rounded-xl bg-black/70 hover:bg-black/85 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{t.check.removeButton}</span>
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#CFC2A7] bg-[#F6F2E9] px-4 py-8 text-center space-y-1">
                <p className="text-sm font-medium text-[#3D4A40]">{t.check.noPhotoTitle}</p>
                <p className="text-xs text-[#657267]">{t.check.noPhotoHint}</p>
              </div>
            )}
          </div>

          <div className="space-y-3 pt-1">
            <div>
              <h2 className="font-display text-lg font-bold text-[#152419]">
                {t.check.step2Title}
              </h2>
              <p className="text-xs text-[#5A675C]">{t.check.step2Hint}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {SYMPTOM_OPTIONS.map((symptom) => {
                const checked = selectedSymptoms.includes(symptom);
                return (
                  <label
                    key={symptom}
                    className={`min-h-[44px] px-3.5 py-2.5 rounded-2xl border flex items-center gap-3 text-sm cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#1F6B43]/10 border-[#1F6B43] text-[#154A2E] font-medium'
                        : 'bg-white border-[#DFD5C0] text-[#1A291E] hover:bg-[#F6F2E9]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSymptom(symptom)}
                      className="w-4 h-4 accent-[#1F6B43] shrink-0"
                    />
                    <span className="capitalize">{translateSymptom(symptom, language)}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="min-h-[44px] flex items-center gap-3 text-xs sm:text-sm text-[#4D5B50] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={useGpsIfAllowed}
              onChange={(e) => setUseGpsIfAllowed(e.target.checked)}
              className="w-4 h-4 accent-[#1F6B43] shrink-0"
            />
            <MapPin className="w-4 h-4 text-[#1F6B43] shrink-0" />
            <span>{t.check.useGpsLabel}</span>
          </label>

          <button
            type="button"
            onClick={handleAnalyse}
            disabled={analyzing || !farm || !selectedFile}
            className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] disabled:opacity-55 text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <Sparkles className="w-5 h-5" />
            <span>{analyzing ? t.check.analysingButton : t.check.analyseButton}</span>
          </button>
        </section>

        {/* Right Column: Early-Warning Result Card */}
        <section className="lg:col-span-6 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-5">
          {analyzing && (
            <div className="py-12 text-center space-y-3">
              <div className="w-9 h-9 rounded-full border-3 border-[#1F6B43] border-t-transparent animate-spin mx-auto" />
              <p className="font-display text-base font-semibold text-[#152419]">
                {t.check.checkingPhotoTitle}
              </p>
              <p className="text-xs text-[#5A675C]">{t.check.checkingPhotoHint}</p>
              {takingLonger && (
                <p
                  role="status"
                  className="text-xs sm:text-sm font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 max-w-sm mx-auto"
                >
                  {t.check.takingLongerNotice}
                </p>
              )}
            </div>
          )}

          {!analyzing && !result && (
            <div className="py-10 text-center space-y-2">
              <p className="font-display text-lg font-bold text-[#152419]">
                {t.check.emptyTitle}
              </p>
              <p className="text-sm text-[#5A675C] max-w-sm mx-auto leading-relaxed">
                {t.check.emptyBody}
              </p>
            </div>
          )}

          {!analyzing && result && severityContainerClass && (
            <div className="space-y-5" data-testid="palm-analysis-result">
              <div className="flex flex-wrap items-start justify-between gap-2.5">
                <div className="space-y-1 min-w-0">
                  <p className="text-xs font-medium text-[#5A675C]">
                    {t.check.detectedIssueLabel}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-[#152419] break-words">
                    {translateIssueName(result.issue, language, result.issue_ar)}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {result.issue.trim().toLowerCase() === 'unclear' ? (
                    <span className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-slate-100 text-slate-700 border border-slate-300">
                      {t.check.photoNotClearBadge}
                    </span>
                  ) : (
                    <>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${severityContainerClass}`}
                      >
                        {translateSeverityLabel(result.severity, language, 'full')}
                      </span>
                      <span className="text-sm font-bold text-[#1A291E] tabular-nums whitespace-nowrap">
                        {t.check.confidenceLabel(result.confidencePercent)}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {result.needs_expert && (
                <div
                  role="alert"
                  className="rounded-2xl bg-amber-50 border border-amber-300 p-4 flex items-start gap-3 text-amber-950"
                >
                  <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <p className="text-sm font-semibold">{t.check.expertNotice}</p>
                </div>
              )}

              <div className="space-y-4 text-sm text-[#2A392E]">
                {displayedObservations.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-sm text-[#152419]">
                      {t.check.observationsTitle}
                    </h3>
                    <ul
                      dir={useArabicObservations ? 'rtl' : 'ltr'}
                      lang={useArabicObservations ? 'ar' : 'en'}
                      className="list-disc ps-5 space-y-1 text-[#425045]"
                    >
                      {displayedObservations.map((obs, idx) => (
                        <li key={idx}>{obs}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {displayedPossibleCauses.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-sm text-[#152419]">
                      {t.check.possibleCausesTitle}
                    </h3>
                    <ul
                      dir={useArabicCauses ? 'rtl' : 'ltr'}
                      lang={useArabicCauses ? 'ar' : 'en'}
                      className="list-disc ps-5 space-y-1 text-[#425045]"
                    >
                      {displayedPossibleCauses.map((cause, idx) => (
                        <li key={idx}>{cause}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {displayedRecommendedActions.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="font-display font-bold text-sm text-[#152419]">
                      {t.check.recommendedActionsTitle}
                    </h3>
                    <ul
                      dir={useArabicActions ? 'rtl' : 'ltr'}
                      lang={useArabicActions ? 'ar' : 'en'}
                      className="list-disc ps-5 space-y-1 text-[#425045]"
                    >
                      {displayedRecommendedActions.map((action, idx) => (
                        <li key={idx}>{action}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="rounded-2xl bg-[#F6F2E9] border border-[#E3D9C4] p-4 space-y-2">
                  <h3 className="font-display font-bold text-sm text-[#152419]">
                    {t.check.adviceTitle}
                  </h3>
                  <p
                    dir={language === 'ar' ? 'rtl' : 'ltr'}
                    lang={language}
                    className="text-sm text-[#2E3C31] leading-relaxed"
                  >
                    {localizedAdvice}
                  </p>
                </div>
              </div>

              {savedNoticeKey && (
                <div
                  dir={language === 'ar' ? 'rtl' : 'ltr'}
                  lang={language}
                  className={
                    result.issue.trim().toLowerCase() === 'unclear'
                      ? 'rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm text-amber-900 flex items-start gap-2.5 text-start'
                      : 'rounded-2xl bg-[#1F6B43]/10 border border-[#1F6B43]/25 px-4 py-3 text-xs sm:text-sm text-[#154A2E] flex items-start gap-2.5 text-start'
                  }
                >
                  {result.issue.trim().toLowerCase() === 'unclear' ? (
                    <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-[#1F6B43] shrink-0 mt-0.5" />
                  )}
                  <span className="flex-1">{t.check[savedNoticeKey]}</span>
                </div>
              )}

              <p className="text-xs font-medium text-[#5A675C] pt-2 border-t border-[#EAE1CE] text-start">
                {t.check.earlyWarningDisclaimer}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
