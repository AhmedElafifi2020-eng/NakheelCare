import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  LocateFixed,
  Save,
  AlertCircle,
  Database,
  Trash2,
} from 'lucide-react';
import {
  AL_DHAFRA_DEFAULT_LAT,
  AL_DHAFRA_DEFAULT_LON,
  FarmLocationMap,
} from '../components/FarmLocationMap';
import { SkeletonLoader } from '../components/SkeletonLoader';
import { useLanguage } from '../i18n/LanguageContext';
import { translateCropType } from '../i18n/translations';
import type { CropType, Farm, FarmFormInput, IrrigationType } from '../types';

interface MyFarmProps {
  farm: Farm | null;
  loadingFarm: boolean;
  demoCounts: { logs: number; reports: number };
  onSaveFarm: (input: FarmFormInput) => Promise<void>;
  onLoadDemoData: () => Promise<{ addedLogs: number; addedReports: number }>;
  onClearDemoData: () => Promise<{ deletedLogs: number; deletedReports: number }>;
}

const CROP_OPTIONS: CropType[] = ['Date palm', 'Vegetables', 'Fodder', 'Other'];

export function MyFarm({
  farm,
  loadingFarm,
  demoCounts,
  onSaveFarm,
  onLoadDemoData,
  onClearDemoData,
}: MyFarmProps) {
  const { language, t } = useLanguage();
  const [name, setName] = useState('');
  const [cropType, setCropType] = useState<CropType>('Date palm');
  const [treeCount, setTreeCount] = useState('120');
  const [irrigationType, setIrrigationType] = useState<IrrigationType>('drip');
  const [currentDailyLitres, setCurrentDailyLitres] = useState('14000');
  const [latitude, setLatitude] = useState(AL_DHAFRA_DEFAULT_LAT);
  const [longitude, setLongitude] = useState(AL_DHAFRA_DEFAULT_LON);

  const [saving, setSaving] = useState(false);
  const [locating, setLocating] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [demoBusy, setDemoBusy] = useState(false);
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [demoSuccessMsg, setDemoSuccessMsg] = useState<string | null>(null);
  const [demoErrorMsg, setDemoErrorMsg] = useState<string | null>(null);
  const savingLockRef = useRef(false);
  const demoLockRef = useRef(false);

  useEffect(() => {
    if (farm) {
      setName(farm.name);
      setCropType(CROP_OPTIONS.includes(farm.cropType) ? farm.cropType : 'Date palm');
      setTreeCount(String(farm.treeCount));
      setIrrigationType(farm.irrigationType);
      setCurrentDailyLitres(String(farm.currentDailyLitres));
      setLatitude(farm.latitude);
      setLongitude(farm.longitude);
    }
  }, [farm]);

  const handleUseCurrentLocation = () => {
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!navigator.geolocation) {
      setErrorMsg(t.farm.errGeoUnsupported);
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(Number(pos.coords.latitude.toFixed(6)));
        setLongitude(Number(pos.coords.longitude.toFixed(6)));
        setLocating(false);
      },
      () => {
        setLocating(false);
        setErrorMsg(t.farm.errGeoDenied);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (savingLockRef.current) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setErrorMsg(t.app.offlineError);
      return;
    }

    const trimmedName = name.trim();
    const parsedTrees = Number(treeCount);
    const parsedLitres = Number(currentDailyLitres);

    if (!trimmedName) {
      setErrorMsg(t.farm.errEmptyName);
      return;
    }
    if (!Number.isFinite(parsedTrees) || parsedTrees < 1) {
      setErrorMsg(t.farm.errTreeCount);
      return;
    }
    if (!Number.isFinite(parsedLitres) || parsedLitres < 0) {
      setErrorMsg(t.farm.errWaterUse);
      return;
    }

    savingLockRef.current = true;
    setSaving(true);
    try {
      await onSaveFarm({
        name: trimmedName,
        cropType,
        treeCount: Math.round(parsedTrees),
        irrigationType,
        currentDailyLitres: Math.round(parsedLitres),
        latitude,
        longitude,
      });
      setSuccessMsg(farm ? t.farm.saveSuccessExisting : t.farm.saveSuccessNew);
    } catch (err) {
      if (err instanceof Error && err.message === 'SESSION_EXPIRED') {
        setErrorMsg(t.app.sessionExpired);
      } else {
        setErrorMsg(t.farm.saveError);
      }
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const handleLoadDemo = async () => {
    if (demoLockRef.current) return;
    setDemoErrorMsg(null);
    setDemoSuccessMsg(null);
    setConfirmClearDemo(false);

    if (!farm) {
      setDemoErrorMsg(t.app.saveFarmBeforeDemo);
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDemoErrorMsg(t.app.offlineError);
      return;
    }

    demoLockRef.current = true;
    setDemoBusy(true);
    try {
      const { addedLogs, addedReports } = await onLoadDemoData();
      if (addedLogs === 0 && addedReports === 0) {
        setDemoSuccessMsg(t.farm.demoAlreadyLoaded);
      } else {
        setDemoSuccessMsg(t.farm.demoAddedMessage(addedLogs, addedReports));
      }
    } catch (err) {
      console.error('Failed to load demo data:', err);
      if (err instanceof Error && err.message === 'SESSION_EXPIRED') {
        setDemoErrorMsg(t.app.sessionExpired);
      } else {
        setDemoErrorMsg(t.farm.demoLoadError);
      }
    } finally {
      demoLockRef.current = false;
      setDemoBusy(false);
    }
  };

  const handleConfirmClearDemo = async () => {
    if (demoLockRef.current) return;
    setDemoErrorMsg(null);
    setDemoSuccessMsg(null);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setDemoErrorMsg(t.app.offlineError);
      return;
    }

    demoLockRef.current = true;
    setDemoBusy(true);
    try {
      const { deletedLogs, deletedReports } = await onClearDemoData();
      setConfirmClearDemo(false);
      setDemoSuccessMsg(t.farm.demoClearedMessage(deletedLogs, deletedReports));
    } catch (err) {
      console.error('Failed to clear demo data:', err);
      if (err instanceof Error && err.message === 'SESSION_EXPIRED') {
        setDemoErrorMsg(t.app.sessionExpired);
      } else {
        setDemoErrorMsg(t.farm.demoClearError);
      }
    } finally {
      demoLockRef.current = false;
      setDemoBusy(false);
    }
  };

  if (loadingFarm) {
    return <SkeletonLoader variant="farm" label={t.farm.loading} />;
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#152419] text-balance">
          {t.farm.title}
        </h1>
        <p className="text-sm sm:text-base text-[#4D5B50]">
          {farm ? t.farm.subtitleExisting : t.farm.subtitleNew}
        </p>
      </div>

      {successMsg && (
        <div
          role="status"
          className="rounded-2xl bg-[#1F6B43]/10 border border-[#1F6B43]/30 px-4 py-3.5 text-sm text-[#154A2E] flex items-center gap-3"
        >
          <CheckCircle2 className="w-5 h-5 text-[#1F6B43] shrink-0" />
          <span className="font-medium">{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3.5 text-sm text-red-800 flex items-center gap-3"
        >
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form Card */}
        <section className="lg:col-span-6 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="farm-name" className="block text-sm font-semibold text-[#1A291E]">
              {t.farm.farmNameLabel}
            </label>
            <input
              id="farm-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder={t.farm.farmNamePlaceholder}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-[#D8CCB4] text-[#1A291E] placeholder:text-[#8E9689] text-base focus:outline-none focus:ring-2 focus:ring-[#1F6B43]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="crop-type" className="block text-sm font-semibold text-[#1A291E]">
                {t.farm.cropTypeLabel}
              </label>
              <select
                id="crop-type"
                value={cropType}
                onChange={(e) => setCropType(e.target.value as CropType)}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-[#D8CCB4] text-[#1A291E] text-base focus:outline-none focus:ring-2 focus:ring-[#1F6B43]"
              >
                {CROP_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {translateCropType(option, language)}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tree-count" className="block text-sm font-semibold text-[#1A291E]">
                {t.farm.treeCountLabel}
              </label>
              <input
                id="tree-count"
                type="number"
                min={1}
                max={100000}
                step={1}
                value={treeCount}
                onChange={(e) => setTreeCount(e.target.value)}
                className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-[#D8CCB4] text-[#1A291E] text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1F6B43]"
              />
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-sm font-semibold text-[#1A291E]">
              {t.farm.irrigationTypeLabel}
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIrrigationType('drip')}
                aria-pressed={irrigationType === 'drip'}
                className={`min-h-[52px] px-4 py-3 rounded-2xl border text-base font-semibold transition-colors cursor-pointer ${
                  irrigationType === 'drip'
                    ? 'bg-[#1F6B43] border-[#1F6B43] text-white'
                    : 'bg-white border-[#D8CCB4] text-[#1A291E] hover:bg-[#F3EDE0]'
                }`}
              >
                {t.farm.dripButton}
              </button>
              <button
                type="button"
                onClick={() => setIrrigationType('flood')}
                aria-pressed={irrigationType === 'flood'}
                className={`min-h-[52px] px-4 py-3 rounded-2xl border text-base font-semibold transition-colors cursor-pointer ${
                  irrigationType === 'flood'
                    ? 'bg-[#1F6B43] border-[#1F6B43] text-white'
                    : 'bg-white border-[#D8CCB4] text-[#1A291E] hover:bg-[#F3EDE0]'
                }`}
              >
                {t.farm.floodButton}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="current-daily-litres"
              className="block text-sm font-semibold text-[#1A291E]"
            >
              {t.farm.currentWaterLabel}
            </label>
            <input
              id="current-daily-litres"
              type="number"
              min={0}
              max={50000000}
              step={10}
              value={currentDailyLitres}
              onChange={(e) => setCurrentDailyLitres(e.target.value)}
              className="w-full min-h-[48px] px-4 py-3 rounded-2xl bg-white border border-[#D8CCB4] text-[#1A291E] text-base tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1F6B43]"
            />
            <p className="text-xs text-[#5E6B60]">{t.farm.currentWaterHint}</p>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full min-h-[52px] px-6 py-3.5 rounded-2xl bg-[#1F6B43] hover:bg-[#175233] active:scale-[0.99] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2.5 transition-all cursor-pointer"
          >
            <Save className="w-5 h-5" />
            <span>
              {saving
                ? t.farm.savingButton
                : farm
                  ? t.farm.saveChangesButton
                  : t.farm.saveFarmButton}
            </span>
          </button>
        </section>

        {/* Map Card */}
        <section className="lg:col-span-6 bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[#152419]">
                {t.farm.locationTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[#5A675C]">{t.farm.locationHint}</p>
            </div>

            <button
              type="button"
              onClick={handleUseCurrentLocation}
              disabled={locating}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#EAE1CE] hover:bg-[#DFD2B6] active:scale-[0.99] disabled:opacity-60 text-[#175233] font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <LocateFixed className="w-4 h-4 shrink-0" />
              <span>{locating ? t.farm.locatingButton : t.farm.useLocationButton}</span>
            </button>
          </div>

          <FarmLocationMap
            latitude={latitude}
            longitude={longitude}
            onChange={(lat, lon) => {
              setLatitude(lat);
              setLongitude(lon);
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-[#4D5B50] pt-1 tabular-nums">
            <span>{t.farm.selectedCoordinates}</span>
            <span dir="ltr" className="font-medium text-[#1A291E]">
              {latitude.toFixed(4)}, {longitude.toFixed(4)}
            </span>
          </div>
        </section>
      </form>

      {/* Demo Data Management Card */}
      <section
        aria-label={t.farm.demoSectionTitle}
        className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] p-5 sm:p-6 shadow-sm space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#152419]">
              {t.farm.demoSectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#5A675C]">{t.farm.demoSectionBody}</p>
          </div>
          {(demoCounts.logs > 0 || demoCounts.reports > 0) && (
            <span className="self-start sm:self-auto px-3 py-1 rounded-full bg-amber-100 text-amber-950 border border-amber-300 text-xs font-semibold whitespace-nowrap tabular-nums">
              {t.farm.demoCountsBadge(demoCounts.logs, demoCounts.reports)}
            </span>
          )}
        </div>

        {!farm && (
          <p className="text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
            {t.farm.demoSaveFarmFirst}
          </p>
        )}

        {demoSuccessMsg && (
          <div
            role="status"
            className="rounded-2xl bg-[#1F6B43]/10 border border-[#1F6B43]/30 px-4 py-3 text-sm text-[#154A2E] flex items-center gap-2.5"
          >
            <CheckCircle2 className="w-4 h-4 text-[#1F6B43] shrink-0" />
            <span className="font-medium">{demoSuccessMsg}</span>
          </div>
        )}

        {demoErrorMsg && (
          <div
            role="alert"
            className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800 flex items-center gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{demoErrorMsg}</span>
          </div>
        )}

        {confirmClearDemo ? (
          <div className="rounded-2xl bg-[#F6F2E9] border border-[#D8CCB4] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm font-medium text-[#152419]">
              {t.farm.demoConfirmDelete(demoCounts.logs, demoCounts.reports)}
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClearDemo(false)}
                disabled={demoBusy}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#D8CCB4] text-sm font-semibold text-[#1A291E] hover:bg-[#EAE1CE] cursor-pointer"
              >
                {t.farm.demoCancel}
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmClearDemo()}
                disabled={demoBusy}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 disabled:opacity-60 text-sm font-semibold text-white cursor-pointer"
              >
                {demoBusy ? t.farm.demoClearing : t.farm.demoConfirmClear}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void handleLoadDemo()}
              disabled={!farm || demoBusy}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-[#EAE1CE] hover:bg-[#DFD2B6] active:scale-[0.99] disabled:opacity-55 text-[#175233] font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Database className="w-4 h-4 shrink-0" />
              <span>{demoBusy ? t.farm.demoWorking : t.farm.demoLoadButton}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setDemoErrorMsg(null);
                setDemoSuccessMsg(null);
                setConfirmClearDemo(true);
              }}
              disabled={demoBusy || (demoCounts.logs === 0 && demoCounts.reports === 0)}
              className="min-h-[48px] px-5 py-3 rounded-2xl bg-white border border-[#D8CCB4] hover:border-red-300 hover:bg-red-50 active:scale-[0.99] disabled:opacity-50 text-red-700 font-semibold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Trash2 className="w-4 h-4 shrink-0" />
              <span>{t.farm.demoClearButton}</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
