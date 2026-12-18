export type NavTab = 'dashboard' | 'farm' | 'check' | 'irrigation' | 'history';

export type CropType = 'Date palm' | 'Vegetables' | 'Fodder' | 'Other';

export type IrrigationType = 'drip' | 'flood';

export interface Farm {
  id: string;
  ownerUid: string;
  name: string;
  latitude: number;
  longitude: number;
  cropType: CropType;
  treeCount: number;
  irrigationType: IrrigationType;
  currentDailyLitres: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FarmFormInput {
  name: string;
  latitude: number;
  longitude: number;
  cropType: CropType;
  treeCount: number;
  irrigationType: IrrigationType;
  currentDailyLitres: number;
}

export type PalmSeverity = 'low' | 'medium' | 'high';

export interface PalmAnalysisResult {
  earlyWarningOnly: true;
  issue: string;
  issue_ar?: string;
  severity: PalmSeverity;
  confidencePercent: number;
  observations: string[];
  observations_ar: string[];
  possible_causes: string[];
  possible_causes_ar: string[];
  recommended_actions: string[];
  recommended_actions_ar: string[];
  needs_expert: boolean;
  advice_ar: string;
  advice_en: string;
}

export interface PalmReportInput {
  farmId: string;
  thumbnail: string;
  symptoms: string[];
  aiIssue: string;
  aiSeverity: PalmSeverity;
  aiConfidence: number;
  aiAdvice: string;
  latitude: number;
  longitude: number;
  isDemo?: boolean;
  needsExpert?: boolean;
  observations?: string[];
  observationsAr?: string[];
  possibleCauses?: string[];
  possibleCausesAr?: string[];
  recommendedActions?: string[];
  recommendedActionsAr?: string[];
  adviceAr?: string;
  issueAr?: string;
}

export interface PalmReport extends PalmReportInput {
  id: string;
  ownerUid: string;
  createdAt?: unknown;
}

export interface WeatherForecastDay {
  date: string;
  et0Mm: number;
  tempMaxC: number;
  windSpeedMaxKmh: number;
  precipitationMm: number;
}

export interface WeatherResponse {
  location: {
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    temperatureC: number;
    humidityPercent: number;
    windSpeedKmh: number;
    weatherCode: number;
    et0Mm: number;
  };
  forecast: WeatherForecastDay[];
}

export interface IrrigationLogInput {
  farmId: string;
  date: string;
  et0Mm: number;
  recommendedLitres: number;
  currentLitres: number;
  litresSaved: number;
  isDemo?: boolean;
}

export interface IrrigationLog extends IrrigationLogInput {
  id: string;
  ownerUid: string;
  createdAt?: unknown;
}
