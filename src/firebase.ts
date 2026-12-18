import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  collection,
  query,
  where,
  limit,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  NetworkRequestError,
  SessionExpiredError,
  executeAuthenticatedFetch,
  isIdTokenOlderThanThreshold,
} from './utils/authFetch';
import {
  generateDemoIrrigationLogs,
  generateDemoPalmReports,
  isDemoRecord,
} from './utils/demoData';
import type {
  Farm,
  FarmFormInput,
  IrrigationLog,
  IrrigationLogInput,
  PalmReport,
  PalmReportInput,
} from './types';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export async function getCurrentUserIdToken(forceRefresh = false): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new SessionExpiredError();
  }

  try {
    if (forceRefresh) {
      return await currentUser.getIdToken(true);
    }

    let shouldForceRefresh = false;
    try {
      const tokenResult = await currentUser.getIdTokenResult(false);
      shouldForceRefresh = isIdTokenOlderThanThreshold(
        tokenResult.issuedAtTime,
        tokenResult.expirationTime,
      );
    } catch (metaErr) {
      const code =
        metaErr && typeof metaErr === 'object' && 'code' in metaErr
          ? String((metaErr as { code: unknown }).code)
          : '';
      if (code === 'auth/network-request-failed') {
        throw new NetworkRequestError();
      }
      shouldForceRefresh = true;
    }

    return await currentUser.getIdToken(shouldForceRefresh);
  } catch (err) {
    if (err instanceof SessionExpiredError || err instanceof NetworkRequestError) {
      throw err;
    }
    const code =
      err && typeof err === 'object' && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'auth/network-request-failed') {
      throw new NetworkRequestError();
    }
    throw new SessionExpiredError();
  }
}

export async function fetchWithAuth(
  url: string,
  init: RequestInit = {},
): Promise<Response> {
  return executeAuthenticatedFetch({
    url,
    init,
    getToken: getCurrentUserIdToken,
  });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

function getTimestampMillis(value: unknown): number {
  if (!value || typeof value !== 'object') return 0;
  const candidate = value as { toMillis?: () => number; seconds?: number };
  if (typeof candidate.toMillis === 'function') return candidate.toMillis();
  if (typeof candidate.seconds === 'number') return candidate.seconds * 1000;
  return 0;
}

export async function loadMostRecentFarm(ownerUid: string): Promise<Farm | null> {
  const path = 'farms';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', ownerUid),
      limit(20),
    );
    const snapshot = await getDocs(q);
    if (snapshot.empty) {
      return null;
    }

    const farms: Farm[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ownerUid: String(data.ownerUid ?? ownerUid),
        name: String(data.name ?? ''),
        latitude: Number(data.latitude ?? 23.6525),
        longitude: Number(data.longitude ?? 53.7056),
        cropType: (data.cropType as Farm['cropType']) ?? 'Date palm',
        treeCount: Number(data.treeCount ?? 1),
        irrigationType: data.irrigationType === 'flood' ? 'flood' : 'drip',
        currentDailyLitres: Number(data.currentDailyLitres ?? 0),
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });

    farms.sort(
      (a, b) =>
        getTimestampMillis(b.updatedAt ?? b.createdAt) -
        getTimestampMillis(a.updatedAt ?? a.createdAt),
    );

    return farms[0];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserFarm(
  ownerUid: string,
  input: FarmFormInput,
  existingFarmId?: string,
): Promise<Farm> {
  const sanitizedName = input.name.trim().slice(0, 100);
  const sanitizedCrop = input.cropType.trim().slice(0, 80) as Farm['cropType'];
  const sanitizedTreeCount = Math.max(1, Math.min(100000, Math.round(input.treeCount)));
  const sanitizedLitres = Math.max(0, Math.min(50000000, Math.round(input.currentDailyLitres)));
  const latitude = Math.max(-90, Math.min(90, Number(input.latitude.toFixed(6))));
  const longitude = Math.max(-180, Math.min(180, Number(input.longitude.toFixed(6))));

  if (existingFarmId) {
    const path = `farms/${existingFarmId}`;
    try {
      await updateDoc(doc(db, 'farms', existingFarmId), {
        name: sanitizedName,
        latitude,
        longitude,
        cropType: sanitizedCrop,
        treeCount: sanitizedTreeCount,
        irrigationType: input.irrigationType,
        currentDailyLitres: sanitizedLitres,
        updatedAt: serverTimestamp(),
      });
      return {
        id: existingFarmId,
        ownerUid,
        name: sanitizedName,
        latitude,
        longitude,
        cropType: sanitizedCrop,
        treeCount: sanitizedTreeCount,
        irrigationType: input.irrigationType,
        currentDailyLitres: sanitizedLitres,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const newRef = doc(collection(db, 'farms'));
  const path = `farms/${newRef.id}`;
  try {
    await setDoc(newRef, {
      ownerUid,
      name: sanitizedName,
      latitude,
      longitude,
      cropType: sanitizedCrop,
      treeCount: sanitizedTreeCount,
      irrigationType: input.irrigationType,
      currentDailyLitres: sanitizedLitres,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: newRef.id,
      ownerUid,
      name: sanitizedName,
      latitude,
      longitude,
      cropType: sanitizedCrop,
      treeCount: sanitizedTreeCount,
      irrigationType: input.irrigationType,
      currentDailyLitres: sanitizedLitres,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

function sanitizeReportList(items?: string[]): string[] | undefined {
  if (!Array.isArray(items)) return undefined;
  const cleaned = items
    .map((s) => s.trim().slice(0, 400))
    .filter(Boolean)
    .slice(0, 10);
  return cleaned.length > 0 ? cleaned : undefined;
}

export async function savePalmReport(
  ownerUid: string,
  input: PalmReportInput,
): Promise<PalmReport> {
  const newRef = doc(collection(db, 'reports'));
  const path = `reports/${newRef.id}`;

  const sanitizedSymptoms = input.symptoms
    .map((s) => s.trim().slice(0, 100))
    .filter(Boolean)
    .slice(0, 20);
  const sanitizedIssue = input.aiIssue.trim().slice(0, 160) || 'unclear';
  const sanitizedAdvice = input.aiAdvice.trim().slice(0, 2000) || 'Inspect tree closely.';
  const sanitizedConfidence = Math.max(0, Math.min(100, Math.round(input.aiConfidence)));
  const sanitizedThumbnail = input.thumbnail.slice(0, 150000);
  const latitude = Math.max(-90, Math.min(90, Number(input.latitude.toFixed(6))));
  const longitude = Math.max(-180, Math.min(180, Number(input.longitude.toFixed(6))));

  const sanitizedAdviceAr = input.adviceAr?.trim().slice(0, 2000);
  const sanitizedIssueAr = input.issueAr?.trim().slice(0, 160);
  const sanitizedObservations = sanitizeReportList(input.observations);
  const sanitizedObservationsAr = sanitizeReportList(input.observationsAr);
  const sanitizedPossibleCauses = sanitizeReportList(input.possibleCauses);
  const sanitizedPossibleCausesAr = sanitizeReportList(input.possibleCausesAr);
  const sanitizedRecommendedActions = sanitizeReportList(input.recommendedActions);
  const sanitizedRecommendedActionsAr = sanitizeReportList(input.recommendedActionsAr);

  const payload: Record<string, unknown> = {
    ownerUid,
    farmId: input.farmId,
    createdAt: serverTimestamp(),
    thumbnail: sanitizedThumbnail,
    symptoms: sanitizedSymptoms,
    aiIssue: sanitizedIssue,
    aiSeverity: input.aiSeverity,
    aiConfidence: sanitizedConfidence,
    aiAdvice: sanitizedAdvice,
    latitude,
    longitude,
  };
  if (typeof input.needsExpert === 'boolean') {
    payload.needsExpert = input.needsExpert;
  }
  if (sanitizedObservations) {
    payload.observations = sanitizedObservations;
  }
  if (sanitizedObservationsAr) {
    payload.observationsAr = sanitizedObservationsAr;
  }
  if (sanitizedPossibleCauses) {
    payload.possibleCauses = sanitizedPossibleCauses;
  }
  if (sanitizedPossibleCausesAr) {
    payload.possibleCausesAr = sanitizedPossibleCausesAr;
  }
  if (sanitizedRecommendedActions) {
    payload.recommendedActions = sanitizedRecommendedActions;
  }
  if (sanitizedRecommendedActionsAr) {
    payload.recommendedActionsAr = sanitizedRecommendedActionsAr;
  }
  if (sanitizedAdviceAr) {
    payload.adviceAr = sanitizedAdviceAr;
  }
  if (sanitizedIssueAr) {
    payload.issueAr = sanitizedIssueAr;
  }

  try {
    await setDoc(newRef, payload);

    return {
      id: newRef.id,
      ownerUid,
      farmId: input.farmId,
      thumbnail: sanitizedThumbnail,
      symptoms: sanitizedSymptoms,
      aiIssue: sanitizedIssue,
      aiSeverity: input.aiSeverity,
      aiConfidence: sanitizedConfidence,
      aiAdvice: sanitizedAdvice,
      latitude,
      longitude,
      needsExpert: input.needsExpert,
      observations: sanitizedObservations,
      observationsAr: sanitizedObservationsAr,
      possibleCauses: sanitizedPossibleCauses,
      possibleCausesAr: sanitizedPossibleCausesAr,
      recommendedActions: sanitizedRecommendedActions,
      recommendedActionsAr: sanitizedRecommendedActionsAr,
      adviceAr: sanitizedAdviceAr,
      issueAr: sanitizedIssueAr,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertDailyIrrigationLog(
  ownerUid: string,
  input: IrrigationLogInput,
): Promise<{ log: IrrigationLog; updated: boolean }> {
  const safeDate = input.date.trim().slice(0, 10);
  const docId = `${input.farmId}_${safeDate}`;
  const path = `irrigationLogs/${docId}`;
  const docRef = doc(db, 'irrigationLogs', docId);

  const et0Mm = Math.max(0, Math.min(30, Number(input.et0Mm.toFixed(2))));
  const recommendedLitres = Math.max(
    0,
    Math.min(50000000, Number(input.recommendedLitres.toFixed(1))),
  );
  const currentLitres = Math.max(
    0,
    Math.min(50000000, Number(input.currentLitres.toFixed(1))),
  );
  const litresSaved = Math.max(
    -50000000,
    Math.min(50000000, Number(input.litresSaved.toFixed(1))),
  );

  let existingSnap;
  try {
    existingSnap = await getDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    try {
      await updateDoc(docRef, {
        et0Mm,
        recommendedLitres,
        currentLitres,
        litresSaved,
        isDemo: false,
      });
      return {
        updated: true,
        log: {
          id: docId,
          ownerUid,
          farmId: input.farmId,
          date: safeDate,
          et0Mm,
          recommendedLitres,
          currentLitres,
          litresSaved,
          isDemo: false,
        },
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  try {
    await setDoc(docRef, {
      ownerUid,
      farmId: input.farmId,
      date: safeDate,
      et0Mm,
      recommendedLitres,
      currentLitres,
      litresSaved,
      isDemo: false,
      createdAt: serverTimestamp(),
    });
    return {
      updated: false,
      log: {
        id: docId,
        ownerUid,
        farmId: input.farmId,
        date: safeDate,
        et0Mm,
        recommendedLitres,
        currentLitres,
        litresSaved,
        isDemo: false,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadUserReports(ownerUid: string): Promise<PalmReport[]> {
  const path = 'reports';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', ownerUid),
      limit(100),
    );
    const snapshot = await getDocs(q);

    const reports: PalmReport[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      const rawSeverity = String(data.aiSeverity ?? 'low');
      const aiSeverity: PalmReport['aiSeverity'] =
        rawSeverity === 'high' || rawSeverity === 'medium' ? rawSeverity : 'low';

      return {
        id: docSnap.id,
        ownerUid: String(data.ownerUid ?? ownerUid),
        farmId: String(data.farmId ?? ''),
        createdAt: data.createdAt,
        thumbnail: String(data.thumbnail ?? ''),
        symptoms: Array.isArray(data.symptoms)
          ? data.symptoms.map((s) => String(s))
          : [],
        aiIssue: String(data.aiIssue ?? 'Unknown issue'),
        aiSeverity,
        aiConfidence: Number(data.aiConfidence ?? 0),
        aiAdvice: String(data.aiAdvice ?? ''),
        latitude: Number(data.latitude ?? 23.6525),
        longitude: Number(data.longitude ?? 53.7056),
        isDemo: data.isDemo === true,
        needsExpert: data.needsExpert === true,
        observations: Array.isArray(data.observations)
          ? data.observations.map((s) => String(s))
          : undefined,
        observationsAr: Array.isArray(data.observationsAr)
          ? data.observationsAr.map((s) => String(s))
          : undefined,
        possibleCauses: Array.isArray(data.possibleCauses)
          ? data.possibleCauses.map((s) => String(s))
          : undefined,
        possibleCausesAr: Array.isArray(data.possibleCausesAr)
          ? data.possibleCausesAr.map((s) => String(s))
          : undefined,
        recommendedActions: Array.isArray(data.recommendedActions)
          ? data.recommendedActions.map((s) => String(s))
          : undefined,
        recommendedActionsAr: Array.isArray(data.recommendedActionsAr)
          ? data.recommendedActionsAr.map((s) => String(s))
          : undefined,
        adviceAr: typeof data.adviceAr === 'string' ? data.adviceAr : undefined,
        issueAr: typeof data.issueAr === 'string' ? data.issueAr : undefined,
      };
    });

    reports.sort(
      (a, b) => getTimestampMillis(b.createdAt) - getTimestampMillis(a.createdAt),
    );

    return reports;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deletePalmReport(reportId: string): Promise<void> {
  const path = `reports/${reportId}`;
  try {
    await deleteDoc(doc(db, 'reports', reportId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadUserIrrigationLogs(
  ownerUid: string,
): Promise<IrrigationLog[]> {
  const path = 'irrigationLogs';
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', ownerUid),
      limit(100),
    );
    const snapshot = await getDocs(q);

    const logs: IrrigationLog[] = snapshot.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: docSnap.id,
        ownerUid: String(data.ownerUid ?? ownerUid),
        farmId: String(data.farmId ?? ''),
        date: String(data.date ?? ''),
        et0Mm: Number(data.et0Mm ?? 0),
        recommendedLitres: Number(data.recommendedLitres ?? 0),
        currentLitres: Number(data.currentLitres ?? 0),
        litresSaved: Number(data.litresSaved ?? 0),
        createdAt: data.createdAt,
        isDemo: data.isDemo === true,
      };
    });

    logs.sort((a, b) => b.date.localeCompare(a.date));

    return logs;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadDemoDataForFarm(
  ownerUid: string,
  farm: Farm,
): Promise<{ addedLogs: number; addedReports: number }> {
  const now = new Date();

  let existingLogsSnap;
  try {
    existingLogsSnap = await getDocs(
      query(
        collection(db, 'irrigationLogs'),
        where('ownerUid', '==', ownerUid),
        limit(500),
      ),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'irrigationLogs');
  }

  let existingReportsSnap;
  try {
    existingReportsSnap = await getDocs(
      query(
        collection(db, 'reports'),
        where('ownerUid', '==', ownerUid),
        limit(500),
      ),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }

  const existingDatesForFarm = new Set<string>();
  const existingLogIds = new Set<string>();
  for (const docSnap of existingLogsSnap.docs) {
    existingLogIds.add(docSnap.id);
    const data = docSnap.data();
    if (String(data.farmId ?? '') === farm.id && typeof data.date === 'string') {
      existingDatesForFarm.add(data.date);
    }
  }

  const existingReportIds = new Set(existingReportsSnap.docs.map((d) => d.id));

  const demoLogs = generateDemoIrrigationLogs({
    farmId: farm.id,
    treeCount: farm.treeCount,
    irrigationType: farm.irrigationType,
    existingDates: existingDatesForFarm,
    now,
  });

  const demoReports = generateDemoPalmReports({
    farmId: farm.id,
    farmLatitude: farm.latitude,
    farmLongitude: farm.longitude,
    now,
  });

  const batch = writeBatch(db);
  let addedLogs = 0;
  let addedReports = 0;

  for (const log of demoLogs) {
    const docId = `${farm.id}_${log.date}`;
    if (existingLogIds.has(docId)) {
      continue;
    }
    const docRef = doc(db, 'irrigationLogs', docId);
    batch.set(docRef, {
      ownerUid,
      farmId: farm.id,
      date: log.date,
      et0Mm: log.et0Mm,
      recommendedLitres: log.recommendedLitres,
      currentLitres: log.currentLitres,
      litresSaved: log.litresSaved,
      isDemo: true,
      createdAt: serverTimestamp(),
    });
    addedLogs += 1;
  }

  for (const report of demoReports) {
    const docId = `demo_${farm.id}_r${String(report.demoIndex).padStart(2, '0')}`;
    if (existingReportIds.has(docId)) {
      continue;
    }

    const safeTimestamp = Timestamp.fromDate(
      new Date(Math.min(report.createdAtDate.getTime(), Date.now() - 60_000)),
    );
    const docRef = doc(db, 'reports', docId);
    batch.set(docRef, {
      ownerUid,
      farmId: farm.id,
      createdAt: safeTimestamp,
      thumbnail: report.thumbnail,
      symptoms: report.symptoms,
      aiIssue: report.aiIssue,
      aiSeverity: report.aiSeverity,
      aiConfidence: report.aiConfidence,
      aiAdvice: report.aiAdvice,
      latitude: report.latitude,
      longitude: report.longitude,
      isDemo: true,
      needsExpert: report.needsExpert,
      observations: report.observations,
      observationsAr: report.observationsAr,
      possibleCauses: report.possibleCauses,
      possibleCausesAr: report.possibleCausesAr,
      recommendedActions: report.recommendedActions,
      recommendedActionsAr: report.recommendedActionsAr,
      adviceAr: report.adviceAr,
    });
    addedReports += 1;
  }

  if (addedLogs > 0 || addedReports > 0) {
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'demoDataBatch');
    }
  }

  return { addedLogs, addedReports };
}

export async function clearDemoDataForUser(
  ownerUid: string,
): Promise<{ deletedLogs: number; deletedReports: number }> {
  let logsSnap;
  try {
    logsSnap = await getDocs(
      query(
        collection(db, 'irrigationLogs'),
        where('ownerUid', '==', ownerUid),
        limit(500),
      ),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'irrigationLogs');
  }

  let reportsSnap;
  try {
    reportsSnap = await getDocs(
      query(
        collection(db, 'reports'),
        where('ownerUid', '==', ownerUid),
        limit(500),
      ),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }

  const demoLogRefs = logsSnap.docs
    .filter((docSnap) => {
      const data = docSnap.data();
      return isDemoRecord(data) && data.ownerUid === ownerUid;
    })
    .map((docSnap) => docSnap.ref);

  const demoReportRefs = reportsSnap.docs
    .filter((docSnap) => {
      const data = docSnap.data();
      return isDemoRecord(data) && data.ownerUid === ownerUid;
    })
    .map((docSnap) => docSnap.ref);

  const allRefs = [...demoLogRefs, ...demoReportRefs];

  for (let i = 0; i < allRefs.length; i += 400) {
    const chunk = allRefs.slice(i, i + 400);
    const batch = writeBatch(db);
    for (const ref of chunk) {
      batch.delete(ref);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'clearDemoDataBatch');
    }
  }

  return {
    deletedLogs: demoLogRefs.length,
    deletedReports: demoReportRefs.length,
  };
}
