import { getTimestampMs } from '../utils/analytics';
import type { CropType, IrrigationType, PalmReport, PalmSeverity } from '../types';

export type Language = 'en' | 'ar';

export const LANGUAGE_STORAGE_KEY = 'nakheelcare_language';

export interface TranslationStrings {
  brandName: string;
  locationTag: string;
  langToggleLabel: string;
  langEn: string;
  langAr: string;
  nav: {
    dashboard: string;
    farm: string;
    check: string;
    irrigation: string;
    history: string;
    signOut: string;
    signOutAriaWithEmail: (email: string) => string;
    primaryNavAria: string;
    mobileNavAria: string;
    footerDisclaimer: string;
  };
  app: {
    checkingSession: string;
    signInFailed: string;
    saveFarmBeforeDemo: string;
    loadingDataError: string;
    retryLoadButton: string;
    sessionExpired: string;
    signInAgainButton: string;
    offlineError: string;
    errorBoundaryTitle: string;
    errorBoundaryBody: string;
    errorBoundaryReload: string;
  };
  login: {
    eyebrow: string;
    heroTitle: string;
    heroBody: string;
    feature1Title: string;
    feature1Body: string;
    feature2Title: string;
    feature2Body: string;
    cardTitle: string;
    cardBody: string;
    signInButton: string;
    signingInButton: string;
    privacyNote: string;
    footer: string;
  };
  crops: Record<CropType, string>;
  irrigationTypes: Record<IrrigationType, string>;
  severityShort: Record<PalmSeverity, string>;
  severityFull: Record<PalmSeverity, string>;
  symptoms: Record<string, string>;
  common: {
    includesDemoData: string;
    demoTag: string;
    treesCount: (count: number) => string;
    litresUnit: string;
    litresPerTreeUnit: string;
    litresPerDayUnit: string;
    mmDayUnit: string;
    mmUnit: string;
    kmhUnit: string;
    celsiusUnit: string;
    justNow: string;
  };
  farm: {
    title: string;
    subtitleExisting: string;
    subtitleNew: string;
    loading: string;
    farmNameLabel: string;
    farmNamePlaceholder: string;
    cropTypeLabel: string;
    treeCountLabel: string;
    irrigationTypeLabel: string;
    dripButton: string;
    floodButton: string;
    currentWaterLabel: string;
    currentWaterHint: string;
    savingButton: string;
    saveChangesButton: string;
    saveFarmButton: string;
    locationTitle: string;
    locationHint: string;
    locatingButton: string;
    useLocationButton: string;
    selectedCoordinates: string;
    saveSuccessExisting: string;
    saveSuccessNew: string;
    saveError: string;
    errEmptyName: string;
    errTreeCount: string;
    errWaterUse: string;
    errGeoUnsupported: string;
    errGeoDenied: string;
    demoSectionTitle: string;
    demoSectionBody: string;
    demoCountsBadge: (logs: number, reports: number) => string;
    demoSaveFarmFirst: string;
    demoAlreadyLoaded: string;
    demoAddedMessage: (logs: number, reports: number) => string;
    demoLoadError: string;
    demoClearedMessage: (logs: number, reports: number) => string;
    demoClearError: string;
    demoConfirmDelete: (logs: number, reports: number) => string;
    demoCancel: string;
    demoClearing: string;
    demoConfirmClear: string;
    demoWorking: string;
    demoLoadButton: string;
    demoClearButton: string;
  };
  check: {
    title: string;
    subtitle: string;
    loadingProfile: string;
    setupFarmTitle: string;
    setupFarmBody: string;
    goToFarm: string;
    step1Title: string;
    takePhotoCameraAria: string;
    uploadImageAria: string;
    takePhotoButton: string;
    uploadImageButton: string;
    previewAlt: string;
    removePhotoAria: string;
    removeButton: string;
    noPhotoTitle: string;
    noPhotoHint: string;
    step2Title: string;
    step2Hint: string;
    useGpsLabel: string;
    analysingButton: string;
    analyseButton: string;
    checkingPhotoTitle: string;
    checkingPhotoHint: string;
    takingLongerNotice: string;
    emptyTitle: string;
    emptyBody: string;
    detectedIssueLabel: string;
    photoNotClearBadge: string;
    confidenceLabel: (percent: number) => string;
    expertNotice: string;
    observationsTitle: string;
    possibleCausesTitle: string;
    recommendedActionsTitle: string;
    adviceTitle: string;
    earlyWarningDisclaimer: string;
    errSetupFarmFirst: string;
    errSelectPhotoFirst: string;
    errInvalidImageType: string;
    errImageTooLarge: string;
    errDecodeImage: string;
    errCanvasUnavailable: string;
    errCompressThumbnail: string;
    errOffline: string;
    errNetworkReach: string;
    errTimeout: string;
    errUnreadableAi: string;
    errAnalysisFailed: string;
    errIncompleteAi: string;
    errUnableToAnalyse: string;
    noticeUnclearNotSaved: string;
    noticeSavedGps: string;
    noticeSavedFarmPin: string;
    noticeSaveFailed: string;
  };
  irrigationPage: {
    title: string;
    loadingProfile: string;
    setupSubtitle: string;
    setupFarmTitle: string;
    setupFarmBody: string;
    goToFarm: string;
    farmSummary: (name: string, trees: number, method: string) => string;
    refreshWeather: string;
    loadingWeather: string;
    weatherLoadErrorTitle: string;
    weatherLoadErrorFallback: string;
    weatherParseError: string;
    retryButton: string;
    recommendedPerDay: string;
    perTreeLine: (val: string) => string;
    currentDailyUse: string;
    fromMyFarmBaseline: string;
    waterBalanceTitle: string;
    waterBalanceNotice: string;
    litresSavedPerDay: string;
    percentReductionLine: (pct: number) => string;
    todaysWeatherTitle: string;
    maxTemp: string;
    windSpeed: string;
    rainfall: string;
    et0Label: string;
    savingButton: string;
    saveTodaysAdvice: string;
    saveUpdated: (dateLabel: string) => string;
    saveCreated: (dateLabel: string) => string;
    saveError: string;
    estimateDisclaimer: string;
    forecastTitle: string;
    forecastBadge: string;
    today: string;
    tomorrow: string;
    forecastMetaLine: (et0: number, maxC: number, wind: number, rain: number) => string;
  };
  dashboard: {
    title: string;
    heroTagline: string;
    loading: string;
    subtitleDefault: string;
    subtitleFarm: (name: string, crop: string, trees: number) => string;
    checkMyPalmsBtn: string;
    irrigationAdviceBtn: string;
    howItWorksTitle: string;
    step1Title: string;
    step1Body: string;
    step2Title: string;
    step2Body: string;
    step3Title: string;
    step3Body: string;
    setupBannerTitle: string;
    setupBannerBody: string;
    setupBannerBtn: string;
    kpiSummaryAria: string;
    kpiTotalSaved: string;
    kpiAcrossLogs: (count: number) => string;
    kpiSaved7Days: string;
    kpiRecentWeek: string;
    kpiAvgReduction: string;
    kpiVsCurrentUse: string;
    kpiWarningsWeek: string;
    kpiLast7Days: string;
    kpiHighSeverity: string;
    kpiNeedsInspection: string;
    chartTitle: string;
    chartSubtitle: string;
    chartSeriesLabel: string;
    chartEmptyTitle: string;
    chartEmptyBody: string;
    chartEmptyBtn: string;
    recentAlertsTitle: string;
    viewAllBtn: string;
    alertsEmptyTitle: string;
    alertsEmptyBody: string;
    alertsEmptyBtn: string;
    mapTitle: string;
    mapSubtitle: string;
    legendFarm: string;
    legendLow: string;
    legendMedium: string;
    legendHigh: string;
  };
  history: {
    title: string;
    subtitle: string;
    loading: string;
    tabsAria: string;
    tabAll: string;
    tabWarnings: string;
    tabIrrigation: string;
    deleteError: string;
    chartTitle: string;
    chartSubtitle: string;
    chartEmptyTitle: string;
    chartEmptyBody: string;
    chartEmptyBtn: string;
    seriesCurrent: string;
    seriesRecommended: string;
    seriesCumulative: string;
    savedLogsTitle: string;
    et0Value: (val: number) => string;
    colRecommended: string;
    colCurrent: string;
    colSaved: string;
    reportsTitle: string;
    reportsCount: (count: number) => string;
    reportsEmptyTitle: string;
    reportsEmptyBody: string;
    reportsEmptyBtn: string;
    confidenceLabel: (percent: number) => string;
    expertNotice: string;
    confirmDeletePrompt: string;
    cancelBtn: string;
    deletingBtn: string;
    confirmDeleteBtn: string;
    deleteBtn: string;
    deleteAria: (issue: string) => string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationStrings> = {
  en: {
    brandName: 'NakheelCare',
    locationTag: 'Al Dhafra, UAE',
    langToggleLabel: 'Language selector',
    langEn: 'EN',
    langAr: 'عربي',
    nav: {
      dashboard: 'Dashboard',
      farm: 'My Farm',
      check: 'Check',
      irrigation: 'Irrigation',
      history: 'History',
      signOut: 'Sign out',
      signOutAriaWithEmail: (email) => `Sign out (${email})`,
      primaryNavAria: 'Primary',
      mobileNavAria: 'Mobile Navigation',
      footerDisclaimer: 'Early-warning tool. Not a replacement for expert inspection.',
    },
    app: {
      checkingSession: 'Checking your session...',
      signInFailed: 'Could not complete Google sign-in. Please allow popups and try again.',
      saveFarmBeforeDemo: 'Please save your farm first before loading demo data.',
      loadingDataError:
        "We couldn't load your farm records right now. Please check your connection and try again.",
      retryLoadButton: 'Retry',
      sessionExpired: 'Your session expired. Please sign in again.',
      signInAgainButton: 'Sign in',
      offlineError:
        'You appear to be offline. Please check your internet connection and try again.',
      errorBoundaryTitle: 'Something went wrong',
      errorBoundaryBody:
        'We hit an unexpected issue while loading your farm data. Please reload the page to try again.',
      errorBoundaryReload: 'Reload app',
    },
    login: {
      eyebrow: 'Date Palm Protection · Smart Desert Irrigation',
      heroTitle: 'Protect your date palms and save every litre of irrigation water.',
      heroBody:
        'Spot early signs of pest stress from a palm photo and get daily water recommendations tailored to live Al Dhafra evapotranspiration weather data.',
      feature1Title: 'Early Pest Warning',
      feature1Body: 'Flag frond wilting, trunk oozing, or water stress early from a phone photo.',
      feature2Title: 'Daily ET0 Guidance',
      feature2Body: 'Track exact daily litres per tree and measure water saved across your farm.',
      cardTitle: 'Sign in to your farm',
      cardBody:
        'Sign in with your Google account to save your farm location, palm inspection reports, and daily irrigation logs.',
      signInButton: 'Sign in with Google',
      signingInButton: 'Signing in...',
      privacyNote:
        'Your farm records are private to your account. AI photo checks provide early warnings and are not a confirmed diagnosis.',
      footer: 'NakheelCare · Built for sustainable date palm farming in Al Dhafra',
    },
    crops: {
      'Date palm': 'Date palm',
      Vegetables: 'Vegetables',
      Fodder: 'Fodder',
      Other: 'Other',
    },
    irrigationTypes: {
      drip: 'Drip',
      flood: 'Flood',
    },
    severityShort: {
      low: 'Low',
      medium: 'Medium',
      high: 'High',
    },
    severityFull: {
      low: 'Low severity',
      medium: 'Medium severity',
      high: 'High severity',
    },
    symptoms: {
      'wilting or drooping fronds': 'wilting or drooping fronds',
      'yellowing fronds': 'yellowing fronds',
      'oozing brown liquid': 'oozing brown liquid',
      'chewed fibre or sawdust': 'chewed fibre or sawdust',
      'holes in the trunk': 'holes in the trunk',
      'collapsed crown': 'collapsed crown',
      'dried tips': 'dried tips',
    },
    common: {
      includesDemoData: 'Includes demo data',
      demoTag: 'Demo',
      treesCount: (count) => `${formatNumber(count, 'en')} trees`,
      litresUnit: 'L',
      litresPerTreeUnit: 'L/tree',
      litresPerDayUnit: 'L/day',
      mmDayUnit: 'mm/day',
      mmUnit: 'mm',
      kmhUnit: 'km/h',
      celsiusUnit: '°C',
      justNow: 'Just now',
    },
    farm: {
      title: 'My Farm',
      subtitleExisting: 'Review or update your Al Dhafra farm details and pin location.',
      subtitleNew:
        'Set up your farm profile and pin your location in Al Dhafra to tailor weather and irrigation advice.',
      loading: 'Loading your saved farm...',
      farmNameLabel: 'Farm name',
      farmNamePlaceholder: 'e.g. Liwa Oasis North Plot',
      cropTypeLabel: 'Crop type',
      treeCountLabel: 'Number of trees',
      irrigationTypeLabel: 'Irrigation type',
      dripButton: 'Drip',
      floodButton: 'Flood',
      currentWaterLabel: 'Current daily water use (litres)',
      currentWaterHint: 'Used as your baseline to measure daily litres saved.',
      savingButton: 'Saving farm...',
      saveChangesButton: 'Save changes',
      saveFarmButton: 'Save farm',
      locationTitle: 'Farm location',
      locationHint: 'Tap anywhere on the map or drag the green pin.',
      locatingButton: 'Locating...',
      useLocationButton: 'Use my current location',
      selectedCoordinates: 'Selected coordinates',
      saveSuccessExisting: 'Farm details updated and saved to your account.',
      saveSuccessNew: 'Farm saved! You can update these details anytime.',
      saveError: 'Unable to save your farm right now. Please check your connection and retry.',
      errEmptyName: 'Please enter your farm name.',
      errTreeCount: 'Please enter at least 1 tree.',
      errWaterUse: 'Current daily water use must be 0 litres or more.',
      errGeoUnsupported:
        'Location detection is not supported on this device. Tap the map to set your pin.',
      errGeoDenied:
        'Could not read your GPS location. Please allow location access or tap the map directly.',
      demoSectionTitle: 'Demo data',
      demoSectionBody:
        'Load 30 days of seasonal UAE irrigation logs and 12 early-warning palm reports around your farm pin. Real records are never overwritten or deleted.',
      demoCountsBadge: (logs, reports) =>
        `${formatNumber(logs, 'en')} demo logs · ${formatNumber(reports, 'en')} demo reports`,
      demoSaveFarmFirst: 'Save your farm details above first before loading demo data.',
      demoAlreadyLoaded:
        'Demo data is already loaded for this farm. Clear demo data first if you want to regenerate it.',
      demoAddedMessage: (logs, reports) =>
        `Added ${formatNumber(logs, 'en')} irrigation ${logs === 1 ? 'log' : 'logs'} and ${formatNumber(reports, 'en')} ${reports === 1 ? 'report' : 'reports'}.`,
      demoLoadError:
        'Could not load demo data right now. Please check your connection and retry.',
      demoClearedMessage: (logs, reports) =>
        `Cleared ${formatNumber(logs, 'en')} demo irrigation ${logs === 1 ? 'log' : 'logs'} and ${formatNumber(reports, 'en')} demo ${reports === 1 ? 'report' : 'reports'}. Real records were untouched.`,
      demoClearError: 'Could not clear demo data right now. Please try again.',
      demoConfirmDelete: (logs, reports) =>
        `Delete ${formatNumber(logs, 'en')} demo irrigation logs and ${formatNumber(reports, 'en')} demo reports? Your real data will stay untouched.`,
      demoCancel: 'Cancel',
      demoClearing: 'Clearing...',
      demoConfirmClear: 'Confirm clear',
      demoWorking: 'Working...',
      demoLoadButton: 'Load demo data',
      demoClearButton: 'Clear demo data',
    },
    check: {
      title: 'Check My Palms',
      subtitle:
        'Capture or upload a clear photo of the palm trunk, crown, or fronds for an AI early-warning check.',
      loadingProfile: 'Loading your farm profile...',
      setupFarmTitle: 'Set up My Farm first',
      setupFarmBody:
        'You need a saved farm profile before running and saving palm early-warning reports.',
      goToFarm: 'Go to My Farm',
      step1Title: '1. Palm photo',
      takePhotoCameraAria: 'Take photo with camera',
      uploadImageAria: 'Upload palm image',
      takePhotoButton: 'Take photo',
      uploadImageButton: 'Upload image',
      previewAlt: 'Selected date palm preview',
      removePhotoAria: 'Remove selected photo',
      removeButton: 'Remove',
      noPhotoTitle: 'No photo selected yet',
      noPhotoHint: 'Accepted: JPEG, PNG, or WebP up to 5 MB.',
      step2Title: '2. Visible symptoms (optional)',
      step2Hint: 'Select anything you noticed on this tree.',
      useGpsLabel: 'Use my current GPS location if allowed (otherwise uses farm pin)',
      analysingButton: 'Analysing palm...',
      analyseButton: 'Analyse',
      checkingPhotoTitle: 'Checking palm photo...',
      checkingPhotoHint: 'Resizing photo and reviewing fronds, trunk, and crown signs.',
      takingLongerNotice: 'The analysis is taking longer than usual, please wait.',
      emptyTitle: 'Early-warning report appears here',
      emptyBody:
        'Take or upload a photo on the left and tap Analyse to check for early signs of pest stress or water issues.',
      detectedIssueLabel: 'Detected early-warning issue',
      photoNotClearBadge: 'Photo not clear',
      confidenceLabel: (percent) => `${formatNumber(percent, 'en')}% confidence`,
      expertNotice: 'Please contact the local agriculture authority to confirm.',
      observationsTitle: 'What the AI observed',
      possibleCausesTitle: 'Possible causes',
      recommendedActionsTitle: 'Recommended actions',
      adviceTitle: 'Advice',
      earlyWarningDisclaimer: 'This is an early warning, not a confirmed diagnosis.',
      errSetupFarmFirst: 'Please set up your farm in My Farm first so your report can be saved.',
      errSelectPhotoFirst: 'Please take a palm photo or upload an image first.',
      errInvalidImageType: 'Please choose a valid image file (JPEG, PNG, or WebP).',
      errImageTooLarge: 'Image file is larger than 5 MB. Please choose a smaller photo.',
      errDecodeImage: 'Could not decode this image file. Please try another photo.',
      errCanvasUnavailable: 'Browser canvas is unavailable for image processing.',
      errCompressThumbnail:
        'Unable to compress thumbnail below size limit. Please try another photo.',
      errOffline: 'No internet connection detected. Please reconnect and try again.',
      errNetworkReach:
        'Could not reach the server. Please check your internet connection and try again.',
      errTimeout: 'The analysis took too long. Please try again.',
      errUnreadableAi: 'The AI service returned an unreadable response. Please try again.',
      errAnalysisFailed: 'Palm analysis failed. Please try again.',
      errIncompleteAi: 'The AI response format was incomplete. Please try again.',
      errUnableToAnalyse: 'Unable to analyse this photo right now. Please try again.',
      noticeUnclearNotSaved:
        "This photo wasn't saved because the image wasn't clear enough. Try a closer photo of the palm.",
      noticeSavedGps: 'Report saved to your farm history with your current GPS location.',
      noticeSavedFarmPin: 'Report saved to your farm history using your farm pin location.',
      noticeSaveFailed:
        'Early warning shown above, but we could not save it to history right now.',
    },
    irrigationPage: {
      title: 'Irrigation',
      loadingProfile: 'Loading your farm profile...',
      setupSubtitle:
        'Daily ET0-based irrigation guidance tailored to your farm’s weather and tree count.',
      setupFarmTitle: 'Set up My Farm first',
      setupFarmBody:
        'Save your farm location, tree count, irrigation type, and current daily water use on My Farm so we can calculate your daily water recommendation.',
      goToFarm: 'Go to My Farm',
      farmSummary: (name, trees, method) =>
        `${name} · ${formatNumber(trees, 'en')} trees · ${method} irrigation`,
      refreshWeather: 'Refresh weather',
      loadingWeather: 'Fetching live Al Dhafra weather and ET0...',
      weatherLoadErrorTitle: 'Could not load weather forecast',
      weatherLoadErrorFallback: 'Unable to load local weather right now. Please try again.',
      weatherParseError: 'Could not read weather response from server.',
      retryButton: 'Retry',
      recommendedPerDay: 'Recommended per day',
      perTreeLine: (val) => `${val} L per tree`,
      currentDailyUse: 'Current daily use',
      fromMyFarmBaseline: 'From your My Farm baseline',
      waterBalanceTitle: 'Water balance notice',
      waterBalanceNotice:
        'You are using less than the estimated need. Check your trees for water stress.',
      litresSavedPerDay: 'Litres saved per day',
      percentReductionLine: (pct) => `${formatNumber(pct, 'en')}% reduction in water use`,
      todaysWeatherTitle: "Today's weather",
      maxTemp: 'Max temp',
      windSpeed: 'Wind speed',
      rainfall: 'Rainfall',
      et0Label: 'ET0',
      savingButton: 'Saving...',
      saveTodaysAdvice: "Save today's advice",
      saveUpdated: (dateLabel) => `Updated today's irrigation log (${dateLabel}).`,
      saveCreated: (dateLabel) => `Saved today's irrigation advice (${dateLabel}).`,
      saveError: 'Could not save today’s irrigation log. Please try again.',
      estimateDisclaimer: 'Estimate based on local weather. Adjust for your soil and tree age.',
      forecastTitle: '3-day irrigation forecast',
      forecastBadge: 'Based on Open-Meteo ET0',
      today: 'Today',
      tomorrow: 'Tomorrow',
      forecastMetaLine: (et0, maxC, wind, rain) =>
        `ET0 ${et0} mm · Max ${maxC}°C · Wind ${wind} km/h · Rain ${rain} mm`,
    },
    dashboard: {
      title: 'Dashboard',
      heroTagline: 'Smarter water. Healthier palms.',
      loading: 'Loading your farm dashboard...',
      subtitleDefault: 'Track your water savings and early palm alerts across Al Dhafra.',
      subtitleFarm: (name, crop, trees) =>
        `${name} · ${crop} · ${formatNumber(trees, 'en')} trees`,
      checkMyPalmsBtn: 'Check my palms',
      irrigationAdviceBtn: 'Irrigation advice',
      howItWorksTitle: 'How it works',
      step1Title: '1. Add your farm',
      step1Body: 'Pin your farm location, tree count, and current daily water baseline.',
      step2Title: '2. Check your palms with a photo',
      step2Body: 'Capture or upload a palm photo to spot early pest or water stress signs.',
      step3Title: '3. Get irrigation advice and track water saved',
      step3Body: 'Check daily ET0 recommendations and save logs to track water saved over time.',
      setupBannerTitle: 'Set up My Farm to unlock personalised tracking',
      setupBannerBody:
        'Add your farm location, tree count, and baseline water usage to start measuring savings.',
      setupBannerBtn: 'Set up My Farm',
      kpiSummaryAria: 'Farm impact summary',
      kpiTotalSaved: 'Total litres saved',
      kpiAcrossLogs: (count) => `Across ${formatNumber(count, 'en')} ${count === 1 ? 'log' : 'logs'}`,
      kpiSaved7Days: 'Saved last 7 days',
      kpiRecentWeek: 'Recent week',
      kpiAvgReduction: 'Avg reduction',
      kpiVsCurrentUse: 'vs. current use',
      kpiWarningsWeek: 'Warnings this week',
      kpiLast7Days: 'Last 7 days',
      kpiHighSeverity: 'High severity',
      kpiNeedsInspection: 'Needs inspection',
      chartTitle: 'Litres saved (last 30 days)',
      chartSubtitle: 'Daily water savings recorded from your irrigation advice logs.',
      chartSeriesLabel: 'Litres saved',
      chartEmptyTitle: 'No irrigation savings logged yet',
      chartEmptyBody:
        'Visit Irrigation advice and tap "Save today\'s advice" to track daily water saved.',
      chartEmptyBtn: 'Open Irrigation advice',
      recentAlertsTitle: 'Recent alerts',
      viewAllBtn: 'View all',
      alertsEmptyTitle: 'No palm reports yet',
      alertsEmptyBody:
        'Check a palm tree photo to spot early signs of pest stress or water issues.',
      alertsEmptyBtn: 'Check my palms',
      mapTitle: 'Farm & report map',
      mapSubtitle:
        'Click any coloured pin to view the early-warning issue, date, and photo thumbnail.',
      legendFarm: 'Farm',
      legendLow: 'Low',
      legendMedium: 'Medium',
      legendHigh: 'High',
    },
    history: {
      title: 'History',
      subtitle: 'Review past palm early-warning reports and daily water savings logs.',
      loading: 'Loading your farm history...',
      tabsAria: 'History sections',
      tabAll: 'All',
      tabWarnings: 'Early warnings',
      tabIrrigation: 'Irrigation',
      deleteError: 'Could not delete that report. Please try again.',
      chartTitle: 'Water use vs. recommended & cumulative savings',
      chartSubtitle:
        'Compare your current daily baseline against ET0-recommended litres and cumulative water saved.',
      chartEmptyTitle: 'No irrigation logs saved yet',
      chartEmptyBody:
        'Check today\'s weather recommendation and save it to build your water-savings chart.',
      chartEmptyBtn: 'Go to Irrigation',
      seriesCurrent: 'Current (L)',
      seriesRecommended: 'Recommended (L)',
      seriesCumulative: 'Cumulative saved (L)',
      savedLogsTitle: 'Saved irrigation logs',
      et0Value: (val) => `ET0: ${val} mm/day`,
      colRecommended: 'Recommended',
      colCurrent: 'Current',
      colSaved: 'Saved',
      reportsTitle: 'Early-warning reports',
      reportsCount: (count) => `${formatNumber(count, 'en')} ${count === 1 ? 'report' : 'reports'}`,
      reportsEmptyTitle: 'No early-warning reports yet',
      reportsEmptyBody:
        'Take or upload a photo of a date palm on Check My Palms to save your first report.',
      reportsEmptyBtn: 'Check my palms',
      confidenceLabel: (percent) => `${formatNumber(percent, 'en')}% confidence`,
      expertNotice: 'Please contact the local agriculture authority to confirm.',
      confirmDeletePrompt: 'Delete this report?',
      cancelBtn: 'Cancel',
      deletingBtn: 'Deleting...',
      confirmDeleteBtn: 'Confirm delete',
      deleteBtn: 'Delete',
      deleteAria: (issue) => `Delete report ${issue}`,
    },
  },
  ar: {
    brandName: 'NakheelCare',
    locationTag: 'الظفرة، الإمارات',
    langToggleLabel: 'اختيار اللغة',
    langEn: 'EN',
    langAr: 'عربي',
    nav: {
      dashboard: 'لوحة التحكم',
      farm: 'مزرعتي',
      check: 'الفحص',
      irrigation: 'الري',
      history: 'السجل',
      signOut: 'تسجيل الخروج',
      signOutAriaWithEmail: (email) => `تسجيل الخروج (${email})`,
      primaryNavAria: 'التنقل الرئيسي',
      mobileNavAria: 'التنقل على الجوال',
      footerDisclaimer: 'أداة إنذار مبكر. لا تغني عن فحص المختص.',
    },
    app: {
      checkingSession: 'جارٍ التحقق من جلستك...',
      signInFailed:
        'تعذر إكمال تسجيل الدخول بحساب Google. يرجى السماح بالنوافذ المنبثقة والمحاولة مجدداً.',
      saveFarmBeforeDemo: 'يرجى حفظ بيانات مزرعتك أولاً قبل تحميل البيانات التجريبية.',
      loadingDataError:
        'تعذر تحميل سجلات مزرعتك حالياً. يرجى التحقق من الاتصال والمحاولة مجدداً.',
      retryLoadButton: 'إعادة المحاولة',
      sessionExpired: 'انتهت صلاحية جلستك. يرجى تسجيل الدخول مجدداً.',
      signInAgainButton: 'تسجيل الدخول',
      offlineError:
        'يبدو أنك غير متصل بالإنترنت. يرجى التحقق من الاتصال والمحاولة مجدداً.',
      errorBoundaryTitle: 'حدث خطأ غير متوقع',
      errorBoundaryBody:
        'واجهنا مشكلة غير متوقعة أثناء تحميل بيانات مزرعتك. يرجى إعادة تحميل الصفحة للمحاولة مجدداً.',
      errorBoundaryReload: 'إعادة تحميل التطبيق',
    },
    login: {
      eyebrow: 'حماية النخيل · ري صحراوي ذكي',
      heroTitle: 'احمِ نخيلك ووفّر كل لتر من مياه الري.',
      heroBody:
        'اكشف العلامات المبكرة للآفات من صورة النخلة واحصل على توصيات ري يومية مخصصة حسب بيانات البخر نتح المباشرة لمنطقة الظفرة.',
      feature1Title: 'إنذار مبكر للآفات',
      feature1Body:
        'ارصد ذبول السعف أو إفرازات الجذع أو الإجهاد المائي مبكراً عبر صورة من هاتفك.',
      feature2Title: 'توجيه البخر نتح اليومي',
      feature2Body:
        'تتبع الاحتياج الدقيق باللتر لكل نخلة وقِس كمية المياه الموفّرة في مزرعتك.',
      cardTitle: 'سجّل الدخول إلى مزرعتك',
      cardBody:
        'سجّل الدخول بحساب Google لحفظ موقع مزرعتك وتقارير فحص النخيل وسجلات الري اليومية.',
      signInButton: 'تسجيل الدخول بحساب Google',
      signingInButton: 'جارٍ تسجيل الدخول...',
      privacyNote:
        'سجلات مزرعتك خاصة بحسابك فقط. فحص الصور بالذكاء الاصطناعي يقدم إنذاراً مبكراً وليس تشخيصاً مؤكداً.',
      footer: 'NakheelCare · صُمم للزراعة المستدامة للنخيل في الظفرة',
    },
    crops: {
      'Date palm': 'نخيل التمر',
      Vegetables: 'خضراوات',
      Fodder: 'أعلاف',
      Other: 'أخرى',
    },
    irrigationTypes: {
      drip: 'تنقيط',
      flood: 'غمر',
    },
    severityShort: {
      low: 'منخفضة',
      medium: 'متوسطة',
      high: 'عالية',
    },
    severityFull: {
      low: 'خطورة منخفضة',
      medium: 'خطورة متوسطة',
      high: 'خطورة عالية',
    },
    symptoms: {
      'wilting or drooping fronds': 'ذبول أو ارتخاء السعف',
      'yellowing fronds': 'اصفرار السعف',
      'oozing brown liquid': 'إفراز سائل بني',
      'chewed fibre or sawdust': 'ألياف ممضوغة أو نشارة',
      'holes in the trunk': 'ثقوب في الجذع',
      'collapsed crown': 'انهيار القمة النامية',
      'dried tips': 'جفاف الأطراف',
    },
    common: {
      includesDemoData: 'يشمل بيانات تجريبية',
      demoTag: 'تجريبي',
      treesCount: (count) => `${formatNumber(count, 'ar')} شجرة`,
      litresUnit: 'لتر',
      litresPerTreeUnit: 'لتر/نخلة',
      litresPerDayUnit: 'لتر/يوم',
      mmDayUnit: 'مم/يوم',
      mmUnit: 'مم',
      kmhUnit: 'كم/س',
      celsiusUnit: '°م',
      justNow: 'الآن',
    },
    farm: {
      title: 'مزرعتي',
      subtitleExisting: 'راجع أو حدّث تفاصيل مزرعتك في الظفرة وموقعها على الخريطة.',
      subtitleNew:
        'أعد ملف مزرعتك وحدد موقعها في الظفرة لتخصيص بيانات الطقس وتوصيات الري.',
      loading: 'جارٍ تحميل بيانات مزرعتك المحفوظة...',
      farmNameLabel: 'اسم المزرعة',
      farmNamePlaceholder: 'مثال: مزرعة واحة ليوا الشمالية',
      cropTypeLabel: 'نوع المحصول',
      treeCountLabel: 'عدد الأشجار',
      irrigationTypeLabel: 'نظام الري',
      dripButton: 'بالتنقيط',
      floodButton: 'بالغمر',
      currentWaterLabel: 'الاستهلاك اليومي الحالي للمياه (لتر)',
      currentWaterHint: 'يُستخدم كخط أساس لقياس كمية المياه الموفّرة يومياً.',
      savingButton: 'جارٍ الحفظ...',
      saveChangesButton: 'حفظ التعديلات',
      saveFarmButton: 'حفظ المزرعة',
      locationTitle: 'موقع المزرعة',
      locationHint: 'اضغط على أي مكان في الخريطة أو اسحب الدبوس الأخضر.',
      locatingButton: 'جارٍ تحديد الموقع...',
      useLocationButton: 'استخدام موقعي الحالي',
      selectedCoordinates: 'الإحداثيات المحددة',
      saveSuccessExisting: 'تم تحديث تفاصيل المزرعة وحفظها في حسابك.',
      saveSuccessNew: 'تم حفظ المزرعة! يمكنك تعديل هذه البيانات في أي وقت.',
      saveError: 'تعذر حفظ بيانات المزرعة حالياً. يرجى التحقق من الاتصال والمحاولة مجدداً.',
      errEmptyName: 'يرجى إدخال اسم المزرعة.',
      errTreeCount: 'يرجى إدخال شجرة واحدة على الأقل.',
      errWaterUse: 'يجب أن يكون الاستهلاك اليومي الحالي 0 لتر أو أكثر.',
      errGeoUnsupported:
        'تحديد الموقع غير مدعوم على هذا الجهاز. اضغط على الخريطة لتعيين الدبوس.',
      errGeoDenied:
        'تعذر قراءة موقعك عبر GPS. يرجى السماح بالوصول للموقع أو الضغط مباشرة على الخريطة.',
      demoSectionTitle: 'البيانات التجريبية',
      demoSectionBody:
        'حمّل 30 يوماً من سجلات الري الموسمية في الإمارات و12 تقريراً للإنذار المبكر حول موقع مزرعتك. لن يتم استبدال أو حذف السجلات الحقيقية أبداً.',
      demoCountsBadge: (logs, reports) =>
        `${formatNumber(logs, 'ar')} سجل تجريبي · ${formatNumber(reports, 'ar')} تقرير تجريبي`,
      demoSaveFarmFirst: 'احفظ تفاصيل مزرعتك أعلاه أولاً قبل تحميل البيانات التجريبية.',
      demoAlreadyLoaded:
        'البيانات التجريبية محمّلة بالفعل لهذه المزرعة. امسح البيانات التجريبية أولاً إذا أردت إعادة إنشائها.',
      demoAddedMessage: (logs, reports) =>
        `تمت إضافة ${formatNumber(logs, 'ar')} سجل ري و${formatNumber(reports, 'ar')} تقرير فحص.`,
      demoLoadError:
        'تعذر تحميل البيانات التجريبية حالياً. يرجى التحقق من الاتصال والمحاولة مجدداً.',
      demoClearedMessage: (logs, reports) =>
        `تم مسح ${formatNumber(logs, 'ar')} سجل ري تجريبي و${formatNumber(reports, 'ar')} تقرير تجريبي. بقيت سجلاتك الحقيقية كما هي.`,
      demoClearError: 'تعذر مسح البيانات التجريبية حالياً. يرجى المحاولة مجدداً.',
      demoConfirmDelete: (logs, reports) =>
        `هل تريد حذف ${formatNumber(logs, 'ar')} سجل ري تجريبي و${formatNumber(reports, 'ar')} تقرير تجريبي؟ لن تتأثر بياناتك الحقيقية.`,
      demoCancel: 'إلغاء',
      demoClearing: 'جارٍ المسح...',
      demoConfirmClear: 'تأكيد المسح',
      demoWorking: 'جارٍ التنفيذ...',
      demoLoadButton: 'تحميل بيانات تجريبية',
      demoClearButton: 'مسح البيانات التجريبية',
    },
    check: {
      title: 'فحص النخيل',
      subtitle:
        'التقط أو ارفع صورة واضحة لجذع النخلة أو قمتها أو سعفها للحصول على فحص إنذار مبكر بالذكاء الاصطناعي.',
      loadingProfile: 'جارٍ تحميل ملف مزرعتك...',
      setupFarmTitle: 'أعد مزرعتي أولاً',
      setupFarmBody:
        'تحتاج إلى حفظ ملف المزرعة قبل تشغيل تقارير الإنذار المبكر للنخيل وحفظها.',
      goToFarm: 'الانتقال إلى مزرعتي',
      step1Title: '1. صورة النخلة',
      takePhotoCameraAria: 'التقاط صورة بالكاميرا',
      uploadImageAria: 'رفع صورة نخلة',
      takePhotoButton: 'التقاط صورة',
      uploadImageButton: 'رفع صورة',
      previewAlt: 'معاينة صورة النخلة المختارة',
      removePhotoAria: 'إزالة الصورة المختارة',
      removeButton: 'إزالة',
      noPhotoTitle: 'لم يتم اختيار صورة بعد',
      noPhotoHint: 'الصيغ المقبولة: JPEG أو PNG أو WebP حتى 5 ميجابايت.',
      step2Title: '2. الأعراض الظاهرة (اختياري)',
      step2Hint: 'اختر أي علامات لاحظتها على هذه الشجرة.',
      useGpsLabel: 'استخدام موقع GPS الحالي إذا أُتيح (وإلا يُستخدم موقع المزرعة)',
      analysingButton: 'جارٍ تحليل النخلة...',
      analyseButton: 'تحليل',
      checkingPhotoTitle: 'جارٍ فحص صورة النخلة...',
      checkingPhotoHint: 'يتم تصغير الصورة ومراجعة علامات السعف والجذع والقمة.',
      takingLongerNotice: 'يستغرق التحليل وقتاً أطول من المعتاد، يرجى الانتظار.',
      emptyTitle: 'يظهر تقرير الإنذار المبكر هنا',
      emptyBody:
        'التقط أو ارفع صورة ثم اضغط تحليل لفحص العلامات المبكرة للآفات أو الإجهاد المائي.',
      detectedIssueLabel: 'المشكلة المرصودة (إنذار مبكر)',
      photoNotClearBadge: 'الصورة غير واضحة',
      confidenceLabel: (percent) => `نسبة الثقة ${formatNumber(percent, 'ar')}%`,
      expertNotice: 'يرجى التواصل مع الجهة الزراعية المختصة للتأكيد.',
      observationsTitle: 'ما لاحظه الذكاء الاصطناعي',
      possibleCausesTitle: 'الأسباب المحتملة',
      recommendedActionsTitle: 'الإجراءات الموصى بها',
      adviceTitle: 'النصيحة',
      earlyWarningDisclaimer: 'هذا إنذار مبكر وليس تشخيصاً مؤكداً.',
      errSetupFarmFirst: 'يرجى إعداد مزرعتك في صفحة مزرعتي أولاً ليتم حفظ التقرير.',
      errSelectPhotoFirst: 'يرجى التقاط صورة للنخلة أو رفع صورة أولاً.',
      errInvalidImageType: 'يرجى اختيار ملف صورة صالح (JPEG أو PNG أو WebP).',
      errImageTooLarge: 'حجم ملف الصورة أكبر من 5 ميجابايت. يرجى اختيار صورة أصغر.',
      errDecodeImage: 'تعذر قراءة ملف الصورة هذا. يرجى تجربة صورة أخرى.',
      errCanvasUnavailable: 'معالجة الصور غير متاحة في هذا المتصفح حالياً.',
      errCompressThumbnail:
        'تعذر ضغط الصورة المصغرة تحت الحد المسموح. يرجى تجربة صورة أخرى.',
      errOffline: 'لا يوجد اتصال بالإنترنت. يرجى إعادة الاتصال والمحاولة مجدداً.',
      errNetworkReach:
        'تعذر الوصول إلى الخادم. يرجى التحقق من اتصال الإنترنت والمحاولة مجدداً.',
      errTimeout: 'استغرق التحليل وقتاً طويلاً جداً. يرجى المحاولة مجدداً.',
      errUnreadableAi: 'أعاد الذكاء الاصطناعي استجابة غير مقروءة. يرجى المحاولة مجدداً.',
      errAnalysisFailed: 'فشل تحليل الصورة. يرجى المحاولة مجدداً.',
      errIncompleteAi: 'تنسيق استجابة الذكاء الاصطناعي غير مكتمل. يرجى المحاولة مجدداً.',
      errUnableToAnalyse: 'تعذر تحليل هذه الصورة حالياً. يرجى المحاولة مجدداً.',
      noticeUnclearNotSaved:
        'لم يتم حفظ هذه الصورة لأنها لم تكن واضحة بما يكفي. جرّب صورة أقرب للنخلة.',
      noticeSavedGps: 'تم حفظ التقرير في سجل مزرعتك مع موقع GPS الحالي.',
      noticeSavedFarmPin: 'تم حفظ التقرير في سجل مزرعتك باستخدام موقع دبوس المزرعة.',
      noticeSaveFailed:
        'تم عرض الإنذار المبكر أعلاه، لكن تعذر حفظه في السجل حالياً.',
    },
    irrigationPage: {
      title: 'الري',
      loadingProfile: 'جارٍ تحميل ملف مزرعتك...',
      setupSubtitle:
        'توصيات ري يومية مبنية على البخر نتح (ET0) ومخصصة لطقس مزرعتك وعدد أشجارها.',
      setupFarmTitle: 'أعد مزرعتي أولاً',
      setupFarmBody:
        'احفظ موقع مزرعتك وعدد الأشجار ونظام الري والاستهلاك اليومي الحالي في صفحة مزرعتي لنتمكن من حساب توصية المياه اليومية.',
      goToFarm: 'الانتقال إلى مزرعتي',
      farmSummary: (name, trees, method) =>
        `${name} · ${formatNumber(trees, 'ar')} شجرة · ري ${method}`,
      refreshWeather: 'تحديث الطقس',
      loadingWeather: 'جارٍ جلب بيانات طقس الظفرة والبخر نتح المباشرة...',
      weatherLoadErrorTitle: 'تعذر تحميل توقعات الطقس',
      weatherLoadErrorFallback: 'تعذر تحميل الطقس المحلي حالياً. يرجى المحاولة مجدداً.',
      weatherParseError: 'تعذر قراءة استجابة الطقس من الخادم.',
      retryButton: 'إعادة المحاولة',
      recommendedPerDay: 'الكمية الموصى بها يومياً',
      perTreeLine: (val) => `${val} لتر لكل شجرة`,
      currentDailyUse: 'الاستهلاك اليومي الحالي',
      fromMyFarmBaseline: 'من خط الأساس في مزرعتي',
      waterBalanceTitle: 'تنبيه توازن المياه',
      waterBalanceNotice:
        'أنت تستخدم أقل من الاحتياج المقدّر. افحص أشجارك للتأكد من عدم وجود إجهاد مائي.',
      litresSavedPerDay: 'اللترات الموفّرة يومياً',
      percentReductionLine: (pct) => `تخفيض بنسبة ${formatNumber(pct, 'ar')}% في استهلاك المياه`,
      todaysWeatherTitle: 'طقس اليوم',
      maxTemp: 'الحرارة العظمى',
      windSpeed: 'سرعة الرياح',
      rainfall: 'هطول الأمطار',
      et0Label: 'البخر نتح ET0',
      savingButton: 'جارٍ الحفظ...',
      saveTodaysAdvice: 'حفظ توصية اليوم',
      saveUpdated: (dateLabel) => `تم تحديث سجل ري اليوم (${dateLabel}).`,
      saveCreated: (dateLabel) => `تم حفظ توصية ري اليوم (${dateLabel}).`,
      saveError: 'تعذر حفظ سجل ري اليوم. يرجى المحاولة مجدداً.',
      estimateDisclaimer: 'تقدير مبني على الطقس المحلي. عدّله حسب نوع التربة وعمر الأشجار.',
      forecastTitle: 'توقعات الري لـ 3 أيام',
      forecastBadge: 'مبني على البخر نتح Open-Meteo',
      today: 'اليوم',
      tomorrow: 'غداً',
      forecastMetaLine: (et0, maxC, wind, rain) =>
        `ET0 ${et0} مم · العظمى ${maxC}°م · الرياح ${wind} كم/س · الأمطار ${rain} مم`,
    },
    dashboard: {
      title: 'لوحة التحكم',
      heroTagline: 'ريّ أذكى. نخيل أكثر صحة.',
      loading: 'جارٍ تحميل لوحة تحكم مزرعتك...',
      subtitleDefault: 'تتبّع وفورات المياه وتنبيهات النخيل المبكرة في الظفرة.',
      subtitleFarm: (name, crop, trees) =>
        `${name} · ${crop} · ${formatNumber(trees, 'ar')} شجرة`,
      checkMyPalmsBtn: 'فحص النخيل',
      irrigationAdviceBtn: 'توصية الري',
      howItWorksTitle: 'كيف يعمل التطبيق',
      step1Title: '1. أضف مزرعتك',
      step1Body: 'حدّد موقع مزرعتك وعدد النخيل والاستهلاك اليومي الحالي للمياه.',
      step2Title: '2. افحص نخيلك بصورة',
      step2Body: 'التقط أو ارفع صورة للنخلة لرصد العلامات المبكرة للآفات أو الإجهاد المائي.',
      step3Title: '3. احصل على توصية الري وتابع المياه الموفّرة',
      step3Body: 'اطّلع على توصيات البخر نتح اليومية واحفظ السجلات لمتابعة المياه الموفّرة.',
      setupBannerTitle: 'أعد مزرعتي لتفعيل التتبع المخصص',
      setupBannerBody:
        'أضف موقع مزرعتك وعدد الأشجار والاستهلاك المرجعي للمياه لبدء قياس الوفورات.',
      setupBannerBtn: 'إعداد مزرعتي',
      kpiSummaryAria: 'ملخص أثر المزرعة',
      kpiTotalSaved: 'إجمالي اللترات الموفّرة',
      kpiAcrossLogs: (count) => `عبر ${formatNumber(count, 'ar')} سجل`,
      kpiSaved7Days: 'الموفّر آخر 7 أيام',
      kpiRecentWeek: 'الأسبوع الأخير',
      kpiAvgReduction: 'متوسط التوفير',
      kpiVsCurrentUse: 'مقارنة بالاستهلاك الحالي',
      kpiWarningsWeek: 'تنبيهات هذا الأسبوع',
      kpiLast7Days: 'آخر 7 أيام',
      kpiHighSeverity: 'خطورة عالية',
      kpiNeedsInspection: 'تحتاج فحصاً',
      chartTitle: 'اللترات الموفّرة (آخر 30 يوماً)',
      chartSubtitle: 'وفورات المياه اليومية المسجلة من توصيات الري.',
      chartSeriesLabel: 'اللترات الموفّرة',
      chartEmptyTitle: 'لا توجد وفورات ري مسجلة بعد',
      chartEmptyBody:
        'انتقل إلى توصية الري واضغط «حفظ توصية اليوم» لتتبع المياه الموفّرة يومياً.',
      chartEmptyBtn: 'فتح توصية الري',
      recentAlertsTitle: 'أحدث التنبيهات',
      viewAllBtn: 'عرض الكل',
      alertsEmptyTitle: 'لا توجد تقارير نخيل بعد',
      alertsEmptyBody:
        'افحص صورة نخلة لرصد العلامات المبكرة للآفات أو مشاكل المياه.',
      alertsEmptyBtn: 'فحص النخيل',
      mapTitle: 'خريطة المزرعة والتقارير',
      mapSubtitle:
        'اضغط على أي دبوس ملوّن لعرض المشكلة المرصودة والتاريخ والصورة المصغرة.',
      legendFarm: 'المزرعة',
      legendLow: 'منخفضة',
      legendMedium: 'متوسطة',
      legendHigh: 'عالية',
    },
    history: {
      title: 'السجل',
      subtitle: 'راجع تقارير الإنذار المبكر السابقة وسجلات توفير المياه اليومية.',
      loading: 'جارٍ تحميل سجل مزرعتك...',
      tabsAria: 'أقسام السجل',
      tabAll: 'الكل',
      tabWarnings: 'الإنذارات المبكرة',
      tabIrrigation: 'الري',
      deleteError: 'تعذر حذف هذا التقرير. يرجى المحاولة مجدداً.',
      chartTitle: 'الاستهلاك الحالي مقابل الموصى به والوفورات التراكمية',
      chartSubtitle:
        'قارن استهلاكك اليومي المرجعي باللترات الموصى بها والكمية التراكمية الموفّرة.',
      chartEmptyTitle: 'لا توجد سجلات ري محفوظة بعد',
      chartEmptyBody:
        'راجع توصية الطقس اليوم واحفظها لبناء رسم بياني لوفورات المياه.',
      chartEmptyBtn: 'الانتقال إلى الري',
      seriesCurrent: 'الحالي (لتر)',
      seriesRecommended: 'الموصى به (لتر)',
      seriesCumulative: 'الموفّر التراكمي (لتر)',
      savedLogsTitle: 'سجلات الري المحفوظة',
      et0Value: (val) => `ET0: ${val} مم/يوم`,
      colRecommended: 'الموصى به',
      colCurrent: 'الحالي',
      colSaved: 'الموفّر',
      reportsTitle: 'تقارير الإنذار المبكر',
      reportsCount: (count) => `${formatNumber(count, 'ar')} تقرير`,
      reportsEmptyTitle: 'لا توجد تقارير إنذار مبكر بعد',
      reportsEmptyBody:
        'التقط أو ارفع صورة نخلة في صفحة فحص النخيل لحفظ أول تقرير.',
      reportsEmptyBtn: 'فحص النخيل',
      confidenceLabel: (percent) => `نسبة الثقة ${formatNumber(percent, 'ar')}%`,
      expertNotice: 'يرجى التواصل مع الجهة الزراعية المختصة للتأكيد.',
      confirmDeletePrompt: 'هل تريد حذف هذا التقرير؟',
      cancelBtn: 'إلغاء',
      deletingBtn: 'جارٍ الحذف...',
      confirmDeleteBtn: 'تأكيد الحذف',
      deleteBtn: 'حذف',
      deleteAria: (issue) => `حذف تقرير ${issue}`,
    },
  },
};

const ISSUE_TRANSLATIONS_AR: Record<string, string> = {
  healthy: 'سليمة',
  'healthy palm': 'نخلة سليمة',
  'healthy date palm': 'نخلة تمر سليمة',
  'water stress': 'إجهاد مائي',
  'mild water stress': 'إجهاد مائي خفيف',
  'moderate water stress': 'إجهاد مائي متوسط',
  'severe water stress': 'إجهاد مائي شديد',
  'dust mites': 'حلم الغبار',
  'yellowing fronds': 'اصفرار السعف',
  'browning fronds': 'اسمرار السعف',
  'wilting fronds': 'ذبول السعف',
  'wilting or drooping fronds': 'ذبول أو ارتخاء السعف',
  'drooping fronds': 'ارتخاء السعف',
  'dried tips': 'جفاف الأطراف',
  'dry fronds': 'جفاف السعف',
  'frond drying': 'جفاف السعف',
  'severe palm decline': 'تدهور شديد في النخلة',
  'palm decline': 'تدهور النخلة',
  'moderate palm decline': 'تدهور متوسط في النخلة',
  'mild palm decline': 'تدهور طفيف في النخلة',
  'palm stress': 'إجهاد النخلة',
  'heat stress': 'إجهاد حراري',
  'salt stress': 'إجهاد ملحي',
  'salt damage': 'تضرر من الملوحة',
  'nutrient deficiency': 'نقص العناصر الغذائية',
  'collapsed crown': 'انهيار القمة النامية',
  'crown collapse': 'انهيار القمة النامية',
  'crown rot': 'عفن القمة النامية',
  'heart rot': 'عفن القلب',
  'trunk rot': 'عفن الجذع',
  'fungal infection': 'عدوى فطرية',
  'fungal leaf spot': 'تبقع أوراق فطري',
  'leaf spot': 'تبقع الأوراق',
  'leaf spots': 'تبقعات الأوراق',
  'scale insects': 'الحشرات القشرية',
  'pest damage': 'ضرر آفات',
  'insect infestation': 'إصابة حشرية',
  'holes in trunk': 'ثقوب في الجذع',
  'holes in the trunk': 'ثقوب في الجذع',
  'oozing brown liquid': 'إفراز سائل بني',
  'possible red palm weevil signs': 'علامات محتملة لسوسة النخيل الحمراء',
  'possible red palm weevil': 'احتمال الإصابة بسوسة النخيل الحمراء',
  'possible red palm weevil infestation': 'احتمال الإصابة بسوسة النخيل الحمراء',
  'suspected red palm weevil': 'اشتباه سوسة النخيل الحمراء',
  'red palm weevil signs': 'علامات سوسة النخيل الحمراء',
  'red palm weevil infestation': 'إصابة بسوسة النخيل الحمراء',
  'red palm weevil': 'سوسة النخيل الحمراء',
  unclear: 'غير واضح',
  'unknown issue': 'مشكلة غير معروفة',
};

const SERVER_ERROR_TRANSLATIONS_AR: Record<string, string> = {
  'Please upload or capture a palm photo before running the early-warning check.':
    'يرجى رفع أو التقاط صورة للنخلة قبل تشغيل فحص الإنذار المبكر.',
  'Unsupported image format. Please use a JPEG, PNG, or WebP photo.':
    'تنسيق الصورة غير مدعوم. يرجى استخدام صورة JPEG أو PNG أو WebP.',
  'AI early-warning service is not configured yet. Please check GEMINI_API_KEY in Secrets.':
    'خدمة الإنذار المبكر بالذكاء الاصطناعي غير مهيأة بعد.',
  'We could not verify a valid early-warning report from the photo analysis. Please try again with a clearer photo.':
    'تعذر التحقق من تقرير إنذار مبكر صالح من تحليل الصورة. يرجى المحاولة مجدداً بصورة أوضح.',
  'The palm photo analysis service encountered a temporary problem. Please try again in a moment.':
    'واجهت خدمة تحليل صور النخيل مشكلة مؤقتة. يرجى المحاولة مجدداً بعد لحظة.',
  'Please provide valid latitude (-90 to 90) and longitude (-180 to 180).':
    'يرجى تقديم إحداثيات صالحة لخط العرض وخط الطول.',
  'Unable to fetch live weather data from Open-Meteo right now. Please try again.':
    'تعذر جلب بيانات الطقس المباشرة حالياً. يرجى المحاولة مجدداً.',
  'Weather service returned incomplete evapotranspiration data.':
    'أعادت خدمة الطقس بيانات غير مكتملة للبخر نتح.',
  'Could not connect to the weather service. Please check your connection and retry.':
    'تعذر الاتصال بخدمة الطقس. يرجى التحقق من الاتصال وإعادة المحاولة.',
  'Please sign in again to continue.': 'يرجى تسجيل الدخول مجدداً للمتابعة.',
  'Your session expired. Please sign in again to continue.':
    'انتهت صلاحية جلستك. يرجى تسجيل الدخول مجدداً للمتابعة.',
  'Too many palm photo checks in a short time. Please wait a minute and try again.':
    'تم إرسال عدد كبير من طلبات فحص النخيل خلال وقت قصير. يرجى الانتظار دقيقة ثم المحاولة مجدداً.',
  'Daily AI photo analysis limit reached. Please try again later or check your API plan and billing quota.':
    'تم بلوغ الحد اليومي لتحليل صور النخيل بالذكاء الاصطناعي. يرجى المحاولة لاحقاً أو مراجعة خطة الفوترة والحصة الخاصة بك.',
  'AI service is missing GEMINI_API_KEY on the server. Please add it in Settings > Secrets and redeploy.':
    'خدمة الذكاء الاصطناعي تفتقد مفتاح GEMINI_API_KEY على الخادم. يرجى إضافته في Settings > Secrets ثم إعادة النشر.',
  'The Gemini API key on the server was rejected or is invalid. Please check GEMINI_API_KEY in Settings > Secrets.':
    'تم رفض مفتاح Gemini API على الخادم أو أنه غير صالح. يرجى التحقق من GEMINI_API_KEY في Settings > Secrets.',
  'Daily AI photo analysis quota exceeded (429). Please wait for the daily reset or select a billing-enabled API key in Settings > Secrets.':
    'تم تجاوز الحصة اليومية لتحليل صور النخيل بالذكاء الاصطناعي (429). يرجى انتظار التصفير اليومي أو اختيار مفتاح API مفعّل عليه الفوترة في Settings > Secrets.',
  'The AI vision service is temporarily overloaded or unavailable. Please try again in a few moments.':
    'خدمة الذكاء الاصطناعي لتحليل الصور مزدحمة أو غير متاحة مؤقتاً. يرجى المحاولة مجدداً بعد قليل.',
  'The analysis took too long. Please try again.':
    'استغرق التحليل وقتاً طويلاً جداً. يرجى المحاولة مجدداً.',
  'The configured AI vision model was not found or is unavailable for this API key.':
    'نموذج الذكاء الاصطناعي المهيأ غير موجود أو غير متاح لمفتاح API هذا.',
  'The server could not reach the Gemini AI service over the network. Please try again in a moment.':
    'تعذر على الخادم الوصول إلى خدمة Gemini AI عبر الشبكة. يرجى المحاولة مجدداً بعد لحظة.',
  'The AI service could not process this photo request. Please try another JPEG, PNG, or WebP photo.':
    'تعذر على خدمة الذكاء الاصطناعي معالجة طلب الصورة هذا. يرجى تجربة صورة JPEG أو PNG أو WebP أخرى.',
  'The AI photo analysis service returned an unexpected error. Please check the server logs and try again.':
    'أرجعت خدمة تحليل صور النخيل خطأً غير متوقع. يرجى مراجعة سجلات الخادم والمحاولة مجدداً.',
  'Image file is too large. Please choose a smaller JPEG, PNG, or WebP photo.':
    'حجم ملف الصورة كبير جداً. يرجى اختيار صورة JPEG أو PNG أو WebP أصغر.',
  'Invalid request format.': 'تنسيق الطلب غير صالح.',
};

export function translateServerError(
  message: string,
  language: Language,
  fallback: string,
): string {
  if (language === 'en') return message || fallback;
  const trimmed = message.trim();
  return SERVER_ERROR_TRANSLATIONS_AR[trimmed] ?? fallback;
}

export function translateIssueName(
  issue: string,
  language: Language,
  issueAr?: string | null,
): string {
  if (language === 'en') return issue;
  if (typeof issueAr === 'string' && issueAr.trim()) {
    return issueAr.trim();
  }
  const normalized = issue.trim().toLowerCase().replace(/[.!?]+$/g, '').replace(/\s+/g, ' ');
  return ISSUE_TRANSLATIONS_AR[normalized] ?? issue;
}

export function translateSeverityLabel(
  severity: PalmSeverity,
  language: Language,
  variant: 'short' | 'full' = 'short',
): string {
  const dict = TRANSLATIONS[language];
  return variant === 'full' ? dict.severityFull[severity] : dict.severityShort[severity];
}

export function translateCropType(cropType: CropType, language: Language): string {
  return TRANSLATIONS[language].crops[cropType] ?? cropType;
}

export function translateIrrigationType(
  irrigationType: IrrigationType,
  language: Language,
): string {
  return TRANSLATIONS[language].irrigationTypes[irrigationType] ?? irrigationType;
}

export function translateSymptom(symptom: string, language: Language): string {
  if (language === 'en') return symptom;
  return TRANSLATIONS.ar.symptoms[symptom.toLowerCase()] ?? symptom;
}

export function formatNumber(value: number, language: Language): string {
  if (!Number.isFinite(value)) return '0';
  const locale = language === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US';
  return new Intl.NumberFormat(locale).format(value);
}

export function formatLocalizedDate(createdAt: unknown, language: Language): string {
  const ms = getTimestampMs(createdAt);
  if (!ms) return TRANSLATIONS[language].common.justNow;
  const locale = language === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US';
  return new Intl.DateTimeFormat(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatLocalizedIsoDate(
  isoDate: string,
  language: Language,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
): string {
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const locale = language === 'ar' ? 'ar-AE-u-nu-latn' : 'en-US';
  return new Intl.DateTimeFormat(locale, options).format(parsed);
}

export function getLocalizedReportAdvice(
  report: Pick<PalmReport, 'aiAdvice' | 'adviceAr'>,
  language: Language,
): string {
  if (language === 'ar') {
    if (report.adviceAr && report.adviceAr.trim()) {
      return report.adviceAr.trim();
    }
    const parts = report.aiAdvice.split('\n\n');
    if (parts.length > 1) {
      return parts[parts.length - 1].trim();
    }
    return report.aiAdvice;
  }

  if (report.adviceAr && report.aiAdvice.includes(report.adviceAr)) {
    const englishOnly = report.aiAdvice.replace(report.adviceAr, '').trim();
    if (englishOnly) return englishOnly;
  }
  return report.aiAdvice;
}
