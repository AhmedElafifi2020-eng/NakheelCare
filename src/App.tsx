import { useCallback, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { AlertCircle, RefreshCw } from 'lucide-react';
import {
  auth,
  clearDemoDataForUser,
  deletePalmReport,
  googleProvider,
  loadDemoDataForFarm,
  loadMostRecentFarm,
  loadUserIrrigationLogs,
  loadUserReports,
  savePalmReport,
  saveUserFarm,
  upsertDailyIrrigationLog,
} from './firebase';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { Layout } from './components/Layout';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext';
import { Dashboard } from './pages/Dashboard';
import { MyFarm } from './pages/MyFarm';
import { CheckMyPalms } from './pages/CheckMyPalms';
import { Irrigation } from './pages/Irrigation';
import { History } from './pages/History';
import type {
  Farm,
  FarmFormInput,
  IrrigationLog,
  IrrigationLogInput,
  NavTab,
  PalmReport,
  PalmReportInput,
} from './types';

function AppShell() {
  const { t } = useLanguage();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [farm, setFarm] = useState<Farm | null>(null);
  const [reports, setReports] = useState<PalmReport[]>([]);
  const [irrigationLogs, setIrrigationLogs] = useState<IrrigationLog[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataLoadError, setDataLoadError] = useState(false);
  const loadVersionRef = useRef(0);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      loadVersionRef.current += 1;
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loadUserData = useCallback(async (uid: string, isCancelled?: () => boolean) => {
    const requestVersion = ++loadVersionRef.current;
    const isStale = () => Boolean(isCancelled?.()) || loadVersionRef.current !== requestVersion;

    setLoadingData(true);
    setDataLoadError(false);

    try {
      const [loadedFarm, loadedReports, loadedLogs] = await Promise.all([
        loadMostRecentFarm(uid),
        loadUserReports(uid),
        loadUserIrrigationLogs(uid),
      ]);
      if (isStale()) return;
      setFarm(loadedFarm);
      setReports(loadedReports);
      setIrrigationLogs(loadedLogs);
    } catch (err) {
      console.error('Failed to load user farm data:', err);
      if (!isStale()) {
        setDataLoadError(true);
      }
    } finally {
      if (!isStale()) {
        setLoadingData(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      loadVersionRef.current += 1;
      setFarm(null);
      setReports([]);
      setIrrigationLogs([]);
      setDataLoadError(false);
      setLoadingData(false);
      return;
    }

    let cancelled = false;
    void loadUserData(user.uid, () => cancelled);

    return () => {
      cancelled = true;
    };
  }, [authReady, user, loadUserData]);

  const handleSignIn = async () => {
    setAuthError(null);
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      setAuthError(t.app.signInFailed);
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignInAgain = async (): Promise<boolean> => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      await credential.user.getIdToken(true);
      setUser(credential.user);
      setAuthError(null);
      return true;
    } catch (err) {
      console.error('Google re-sign-in failed:', err);
      return false;
    }
  };

  const assertActiveUid = (): string => {
    const activeUid = auth.currentUser?.uid;
    if (!user || !activeUid || activeUid !== user.uid) {
      throw new Error('SESSION_EXPIRED');
    }
    return activeUid;
  };

  const handleSignOut = async () => {
    try {
      loadVersionRef.current += 1;
      await signOut(auth);
      setFarm(null);
      setReports([]);
      setIrrigationLogs([]);
      setDataLoadError(false);
      setAuthError(null);
      setActiveTab('dashboard');
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  };

  const handleSaveFarm = async (input: FarmFormInput) => {
    const activeUid = assertActiveUid();
    const saved = await saveUserFarm(activeUid, input, farm?.id);
    if (auth.currentUser?.uid === activeUid) {
      setFarm(saved);
    }
  };

  const handleSaveReport = async (input: PalmReportInput) => {
    const activeUid = assertActiveUid();
    const saved = await savePalmReport(activeUid, input);
    if (auth.currentUser?.uid === activeUid) {
      setReports((prev) => [{ ...saved, createdAt: new Date() }, ...prev]);
    }
  };

  const handleDeleteReport = async (reportId: string) => {
    const activeUid = assertActiveUid();
    await deletePalmReport(reportId);
    if (auth.currentUser?.uid === activeUid) {
      setReports((prev) => prev.filter((item) => item.id !== reportId));
    }
  };

  const handleSaveIrrigationLog = async (input: IrrigationLogInput) => {
    const activeUid = assertActiveUid();
    const { log, updated } = await upsertDailyIrrigationLog(activeUid, input);
    if (auth.currentUser?.uid === activeUid) {
      setIrrigationLogs((prev) => {
        const next = prev.filter((item) => item.id !== log.id);
        next.push(log);
        next.sort((a, b) => b.date.localeCompare(a.date));
        return next;
      });
    }
    return { updated };
  };

  const handleLoadDemoData = async () => {
    const activeUid = assertActiveUid();
    if (!farm) {
      throw new Error(t.app.saveFarmBeforeDemo);
    }
    const counts = await loadDemoDataForFarm(activeUid, farm);
    if (auth.currentUser?.uid !== activeUid) {
      return counts;
    }
    const [reloadedReports, reloadedLogs] = await Promise.all([
      loadUserReports(activeUid),
      loadUserIrrigationLogs(activeUid),
    ]);
    if (auth.currentUser?.uid === activeUid) {
      setReports(reloadedReports);
      setIrrigationLogs(reloadedLogs);
    }
    return counts;
  };

  const handleClearDemoData = async () => {
    const activeUid = assertActiveUid();
    const counts = await clearDemoDataForUser(activeUid);
    if (auth.currentUser?.uid !== activeUid) {
      return counts;
    }
    const [reloadedReports, reloadedLogs] = await Promise.all([
      loadUserReports(activeUid),
      loadUserIrrigationLogs(activeUid),
    ]);
    if (auth.currentUser?.uid === activeUid) {
      setReports(reloadedReports);
      setIrrigationLogs(reloadedLogs);
    }
    return counts;
  };

  const demoCounts = {
    logs: irrigationLogs.filter((l) => l.isDemo === true).length,
    reports: reports.filter((r) => r.isDemo === true).length,
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F2E9] text-[#1A291E] flex flex-col items-center justify-center p-6">
        <div className="bg-[#FBF9F4] rounded-3xl border border-[#DFD5C0] px-8 py-7 shadow-sm flex flex-col items-center gap-4 max-w-xs w-full text-center">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="md" />
            <p className="font-display text-xl font-bold text-[#175233]">{t.brandName}</p>
          </div>
          <div className="w-7 h-7 rounded-full border-2 border-[#1F6B43] border-t-transparent animate-spin" />
          <p className="text-sm text-[#566358]">{t.app.checkingSession}</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        onSignIn={handleSignIn}
        signingIn={signingIn}
        errorMessage={authError}
      />
    );
  }

  return (
    <Layout
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onSignOut={handleSignOut}
      userEmail={user.email}
    >
      {dataLoadError && (
        <div
          role="alert"
          className="mb-5 rounded-3xl bg-red-50 border border-red-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-3 text-red-900">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <p className="text-sm font-medium">{t.app.loadingDataError}</p>
          </div>
          <button
            type="button"
            onClick={() => void loadUserData(user.uid)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{t.app.retryLoadButton}</span>
          </button>
        </div>
      )}
      {activeTab === 'dashboard' ? (
        <Dashboard
          farm={farm}
          reports={reports}
          irrigationLogs={irrigationLogs}
          loadingData={loadingData}
          onNavigate={setActiveTab}
        />
      ) : activeTab === 'farm' ? (
        <MyFarm
          farm={farm}
          loadingFarm={loadingData}
          demoCounts={demoCounts}
          onSaveFarm={handleSaveFarm}
          onLoadDemoData={handleLoadDemoData}
          onClearDemoData={handleClearDemoData}
        />
      ) : activeTab === 'check' ? (
        <CheckMyPalms
          farm={farm}
          loadingFarm={loadingData}
          onGoToFarm={() => setActiveTab('farm')}
          onSaveReport={handleSaveReport}
          onSignInAgain={handleSignInAgain}
        />
      ) : activeTab === 'irrigation' ? (
        <Irrigation
          farm={farm}
          loadingFarm={loadingData}
          onGoToFarm={() => setActiveTab('farm')}
          onSaveLog={handleSaveIrrigationLog}
          onSignInAgain={handleSignInAgain}
        />
      ) : (
        <History
          reports={reports}
          irrigationLogs={irrigationLogs}
          loadingData={loadingData}
          onDeleteReport={handleDeleteReport}
          onNavigate={setActiveTab}
        />
      )}
    </Layout>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <ErrorBoundary>
        <AppShell />
      </ErrorBoundary>
    </LanguageProvider>
  );
}
