import { calculateIrrigationRecommendation } from './irrigation';
import { toIsoDateString } from './analytics';
import type {
  IrrigationLogInput,
  IrrigationType,
  PalmReportInput,
  PalmSeverity,
} from '../types';

export const DEMO_CURRENT_DAILY_LITRES = 18000;

export interface DemoReportSeed extends PalmReportInput {
  demoIndex: number;
  createdAtDate: Date;
  isDemo: true;
  needsExpert: boolean;
  observations: string[];
  observationsAr: string[];
  possibleCauses: string[];
  possibleCausesAr: string[];
  recommendedActions: string[];
  recommendedActionsAr: string[];
  adviceEn: string;
  adviceAr: string;
}

const SEASONAL_UAE_ET0_SERIES = [
  3.2, 3.5, 3.8, 4.1, 4.4, 4.2, 3.9, 4.6, 4.9, 5.1,
  4.8, 4.5, 4.0, 3.7, 3.4, 3.6, 4.2, 4.7, 5.2, 5.4,
  5.0, 4.6, 4.3, 3.9, 3.5, 3.8, 4.4, 4.8, 5.1, 4.5,
] as const;

function clampCoordinate(value: number, min: number, max: number): number {
  return Number(Math.max(min, Math.min(max, value)).toFixed(6));
}

export function createDemoPalmThumbnailDataUri(accentColor = '#1F6B43'): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">
  <rect width="120" height="120" rx="18" fill="#EFE7D6"/>
  <circle cx="92" cy="28" r="12" fill="#E9C46A" opacity="0.85"/>
  <path d="M56 106 C57 82, 58 62, 60 44 C62 62, 63 82, 64 106 Z" fill="#7C5A3A"/>
  <path d="M60 46 C44 30, 26 30, 16 40 C29 39, 44 43, 60 48 Z" fill="${accentColor}"/>
  <path d="M60 46 C46 22, 30 16, 18 22 C33 25, 47 34, 60 46 Z" fill="#2A8454"/>
  <path d="M60 46 C76 30, 94 30, 104 40 C91 39, 76 43, 60 48 Z" fill="${accentColor}"/>
  <path d="M60 46 C74 22, 90 16, 102 22 C87 25, 73 34, 60 46 Z" fill="#2A8454"/>
  <path d="M60 44 C56 26, 58 14, 60 10 C62 14, 64 26, 60 44 Z" fill="#2E925D"/>
  <path d="M60 48 C42 48, 28 56, 20 68 C33 61, 46 56, 60 50 Z" fill="#185535"/>
  <path d="M60 48 C78 48, 92 56, 100 68 C87 61, 74 56, 60 50 Z" fill="#185535"/>
</svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export function generateDemoIrrigationLogs(params: {
  farmId: string;
  treeCount: number;
  irrigationType: IrrigationType;
  existingDates: Set<string>;
  now?: Date;
}): Array<IrrigationLogInput & { isDemo: true }> {
  const { farmId, treeCount, irrigationType, existingDates, now = new Date() } = params;

  const logs: Array<IrrigationLogInput & { isDemo: true }> = [];
  const start = new Date(now);
  start.setHours(12, 0, 0, 0);
  start.setDate(start.getDate() - 29);

  for (let i = 0; i < 30; i++) {
    const day = new Date(start);
    day.setDate(start.getDate() + i);
    const isoDate = toIsoDateString(day);

    if (existingDates.has(isoDate)) {
      continue;
    }

    const et0Mm = SEASONAL_UAE_ET0_SERIES[i % SEASONAL_UAE_ET0_SERIES.length];
    const calc = calculateIrrigationRecommendation({
      et0Mm,
      treeCount: Math.max(1, Math.round(treeCount)),
      irrigationType,
      currentDailyLitres: DEMO_CURRENT_DAILY_LITRES,
    });

    logs.push({
      farmId,
      date: isoDate,
      et0Mm: calc.et0Mm,
      recommendedLitres: calc.recommendedLitres,
      currentLitres: calc.currentLitres,
      litresSaved: calc.litresSaved,
      isDemo: true,
    });
  }

  return logs;
}

interface ReportTemplate {
  daysAgo: number;
  latOffset: number;
  lonOffset: number;
  aiIssue: string;
  aiSeverity: PalmSeverity;
  aiConfidence: number;
  needsExpert: boolean;
  symptoms: string[];
  observations: string[];
  observationsAr: string[];
  possibleCauses: string[];
  possibleCausesAr: string[];
  recommendedActions: string[];
  recommendedActionsAr: string[];
  adviceEn: string;
  adviceAr: string;
  accentColor: string;
}

const DEMO_REPORT_TEMPLATES: ReportTemplate[] = [
  {
    daysAgo: 1,
    latOffset: 0.018,
    lonOffset: -0.022,
    aiIssue: 'possible red palm weevil signs',
    aiSeverity: 'high',
    aiConfidence: 84,
    needsExpert: true,
    symptoms: ['oozing brown liquid', 'chewed fibre or sawdust', 'holes in the trunk'],
    observations: [
      'Dark reddish-brown sap oozing near the lower trunk leaf bases.',
      'Fibrous sawdust-like frass clustered around a small entry cavity.',
    ],
    observationsAr: [
      'إفراز عصارة بنية محمرة داكنة قرب قواعد السعف في أسفل الجذع.',
      'تجمع نشارة ليفية تشبه الخشب الممضوغ حول فتحة صغيرة في الجذع.',
    ],
    possibleCauses: [
      'Possible early red palm weevil (Rhynchophorus ferrugineus) tunnelling activity.',
      'Secondary trunk fermentation following borer entry.',
    ],
    possibleCausesAr: [
      'احتمال وجود نشاط مبكر لحفر سوسة النخيل الحمراء داخل الجذع.',
      'تخمر ثانوي في أنسجة الجذع بعد دخول الحفار.',
    ],
    recommendedActions: [
      'Isolate the surrounding trees from pruning or offshoot movement immediately.',
      'Contact the local agricultural extension office for on-site inspection and treatment.',
    ],
    recommendedActionsAr: [
      'أوقف تقليم النخيل المجاور أو نقل الفسائل منه فوراً.',
      'تواصل مع مكتب الإرشاد الزراعي المحلي لإجراء فحص ميداني وعلاج متخصص.',
    ],
    adviceEn:
      'High-priority early warning: sap oozing and chewed fibre on the trunk may indicate red palm weevil activity. Please contact the local agriculture authority to confirm before treating.',
    adviceAr:
      'تنبيه مبكر عالي الأهمية: وجود إفرازات بنية وألياف ممضوغة على الجذع قد يشير إلى نشاط سوسة النخيل الحمراء. يرجى التواصل مع الجهة الزراعية المختصة للفحص والتأكيد قبل العلاج.',
    accentColor: '#B91C1C',
  },
  {
    daysAgo: 2,
    latOffset: -0.024,
    lonOffset: 0.031,
    aiIssue: 'water stress',
    aiSeverity: 'medium',
    aiConfidence: 79,
    needsExpert: false,
    symptoms: ['wilting or drooping fronds', 'dried tips'],
    observations: [
      'Outer lower fronds drooping slightly with dry brownish leaflet tips.',
      'Upper central spear leaf remains upright and green.',
    ],
    observationsAr: [
      'ارتخاء طفيف في السعف الخارجي السفلي مع جفاف وبنيّة في أطراف الخوص.',
      'القلب العلوي للنخلة لا يزال منتصباً وأخضر اللون.',
    ],
    possibleCauses: [
      'Uneven drip emitter flow or slightly extended irrigation intervals during warm afternoons.',
      'High soil salinity reducing root water uptake.',
    ],
    possibleCausesAr: [
      'عدم انتظام تدفق نقاطات الري أو تباعد فترات الري خلال فترات الظهيرة الدافئة.',
      'ارتفاع ملوحة التربة مما يقلل امتصاص الجذور للماء.',
    ],
    recommendedActions: [
      'Flush and check drip lines around the root basin for blocked emitters.',
      'Follow today’s ET0-based irrigation schedule and inspect soil moisture 30 cm deep.',
    ],
    recommendedActionsAr: [
      'اغسل خطوط التنقيط حول حوض النخلة وتأكد من عدم انسداد النقاطات.',
      'اتبع جدول الري المبني على البخر نتح اليومي وافحص رطوبة التربة على عمق 30 سم.',
    ],
    adviceEn:
      'Moderate water stress signs visible on outer frond tips. Inspect drip emitters around this palm basin and align watering with today’s ET0 recommendation.',
    adviceAr:
      'تظهر علامات إجهاد مائي متوسطة على أطراف السعف الخارجي. افحص نقاطات الري حول حوض النخلة واضبط كمية المياه وفق توصية البخر نتح اليومية.',
    accentColor: '#C28D38',
  },
  {
    daysAgo: 4,
    latOffset: 0.032,
    lonOffset: 0.015,
    aiIssue: 'dust mites',
    aiSeverity: 'medium',
    aiConfidence: 76,
    needsExpert: false,
    symptoms: ['dried tips'],
    observations: [
      'Fine dusty webbing and pale bronzing visible along young frond leaflets.',
      'No trunk boring or crown collapse observed.',
    ],
    observationsAr: [
      'خيوط غبارية دقيقة وتبرّق باهت على طول خوص السعف الفتي.',
      'لا توجد ثقوب في الجذع أو انهيار في القمة النامية.',
    ],
    possibleCauses: [
      'Date palm dust mite (Oligonychus afrasiaticus) buildup in dry, dusty wind conditions.',
    ],
    possibleCausesAr: [
      'تكاثر حلم غبار النخيل في الأجواء الجافة والرياح المغبرة.',
    ],
    recommendedActions: [
      'Wash affected frond undersides gently and clear dusty weeds near the tree.',
      'Monitor nearby palms and consult an agronomist if webbing spreads onto fruit bunches.',
    ],
    recommendedActionsAr: [
      'اغسل السطح السفلي للسعف المصاب بلطف وأزل الأعشاب المغبرة قرب الشجرة.',
      'راقب النخيل المجاور واستشر المهندس الزراعي إذا امتدت الخيوط إلى العذوق.',
    ],
    adviceEn:
      'Early signs consistent with dust mite webbing on leaflets. Inspect nearby palms and ask your local agricultural advisor about safe mite control if spreading.',
    adviceAr:
      'علامات مبكرة تشير لاحتمال وجود حلم الغبار على الخوص. افحص النخيل المجاور واستشر المرشد الزراعي حول المكافحة الآمنة إذا استمر الانتشار.',
    accentColor: '#EA580C',
  },
  {
    daysAgo: 6,
    latOffset: -0.012,
    lonOffset: -0.028,
    aiIssue: 'healthy',
    aiSeverity: 'low',
    aiConfidence: 91,
    needsExpert: false,
    symptoms: [],
    observations: [
      'Firm upright crown with vibrant green fronds and clean trunk bark.',
      'No oozing sap, holes, or webbing detected.',
    ],
    observationsAr: [
      'قمة منتصبة قوية مع سعف أخضر نضر ولحاء جذع نظيف.',
      'لم تُرصد أي إفرازات أو ثقوب أو خيوط غبارية.',
    ],
    possibleCauses: ['Normal healthy palm growth under balanced irrigation.'],
    possibleCausesAr: ['نمو طبيعي وسليم للنخلة في ظل ري متوازن.'],
    recommendedActions: [
      'Continue routine weekly visual checks and scheduled drip irrigation.',
    ],
    recommendedActionsAr: [
      'واصل الفحص البصري الأسبوعي المعتاد والالتزام بجدول الري بالتنقيط.',
    ],
    adviceEn:
      'This palm looks healthy with strong frond colour and a clean trunk. Keep following your ET0 irrigation plan and check again next week.',
    adviceAr:
      'تبدو هذه النخلة بصحة جيدة مع لون سعف قوي وجذع نظيف. استمر في خطة الري الحالية وافحصها مجدداً الأسبوع القادم.',
    accentColor: '#1F6B43',
  },
  {
    daysAgo: 9,
    latOffset: 0.045,
    lonOffset: -0.035,
    aiIssue: 'yellowing fronds',
    aiSeverity: 'low',
    aiConfidence: 73,
    needsExpert: false,
    symptoms: ['yellowing fronds'],
    observations: [
      'Mild yellowing concentrated on two oldest basal fronds.',
      'New heart fronds appear firm and green.',
    ],
    observationsAr: [
      'اصفرار خفيف يتركز على سعفتين من أقدم السعف القاعدي السفلي.',
      'السعف الجديد في قلب النخلة يبدو متماسكاً وأخضر اللون.',
    ],
    possibleCauses: [
      'Natural senescence of lower fronds or mild nitrogen/magnesium deficiency.',
    ],
    possibleCausesAr: [
      'تقدم طبيعي في عمر السعف السفلي أو نقص بسيط في النيتروجين أو المغنيسيوم.',
    ],
    recommendedActions: [
      'Prune only completely dry basal fronds using sanitised tools.',
      'Review seasonal balanced fertilisation with your farm advisor.',
    ],
    recommendedActionsAr: [
      'قلّم فقط السعف القاعدي الجاف تماماً باستخدام أدوات معقمة.',
      'راجع برنامج التسميد الموسمي المتوازن مع المرشد الزراعي.',
    ],
    adviceEn:
      'Light yellowing on the lowest old fronds is often normal ageing or mild nutrient deficiency. Monitor new growth and seal any pruning cuts.',
    adviceAr:
      'الاصفرار الخفيف في السعف السفلي القديم غالباً ما يكون طبيعياً أو بسبب نقص غذائي بسيط. راقب النمو الجديد وعقّم أدوات التقليم.',
    accentColor: '#16A34A',
  },
  {
    daysAgo: 12,
    latOffset: -0.052,
    lonOffset: 0.041,
    aiIssue: 'possible red palm weevil signs',
    aiSeverity: 'high',
    aiConfidence: 81,
    needsExpert: true,
    symptoms: ['wilting or drooping fronds', 'holes in the trunk', 'oozing brown liquid'],
    observations: [
      'Small oval cavity near an old offshoot scar with wet brown staining.',
      'Several mid-canopy fronds leaning unevenly.',
    ],
    observationsAr: [
      'تجويف بيضاوي صغير قرب أثر فطام فسيلة قديم مع تلوّن بني رطب.',
      'ميلان غير متساوٍ لعدد من السعف في منتصف التاج.',
    ],
    possibleCauses: [
      'Possible red palm weevil infestation inside the upper-mid trunk.',
      'Deep stem borer damage weakening frond attachment.',
    ],
    possibleCausesAr: [
      'احتمال إصابة بسوسة النخيل الحمراء في الجزء الأوسط العلوي من الجذع.',
      'ضرر عميق من حفارات الساق يضعف ارتباط السعف بالجذع.',
    ],
    recommendedActions: [
      'Do not cut open the trunk yourself; mark the tree clearly.',
      'Notify the local agriculture authority promptly for acoustic or pheromone inspection.',
    ],
    recommendedActionsAr: [
      'لا تفتح الجذع بنفسك وضع علامة واضحة على النخلة.',
      'أبلغ الجهة الزراعية المختصة فوراً لإجراء الفحص الصوتي أو الفرموني.',
    ],
    adviceEn:
      'Urgent early warning: trunk cavity and leaning fronds require specialist checking for red palm weevil. Please contact the local agriculture authority to confirm.',
    adviceAr:
      'تنبيه مبكر عاجل: وجود فتحة في الجذع وميلان في السعف يستدعي فحصاً متخصصاً لسوسة النخيل الحمراء. يرجى التواصل مع الجهة الزراعية المختصة للتأكيد.',
    accentColor: '#B91C1C',
  },
  {
    daysAgo: 15,
    latOffset: 0.061,
    lonOffset: 0.029,
    aiIssue: 'water stress',
    aiSeverity: 'medium',
    aiConfidence: 77,
    needsExpert: false,
    symptoms: ['wilting or drooping fronds', 'dried tips'],
    observations: [
      'Dull greyish-green leaflet colour and slight curling during midday heat.',
      'Basin soil surface appears crusted and dry.',
    ],
    observationsAr: [
      'لون باهت رمادي مخضر للخوص مع التفاف طفيف خلال حر الظهيرة.',
      'سطح تربة الحوض يبدو جافاً ومتقشراً.',
    ],
    possibleCauses: [
      'Insufficient root-zone moisture or rapid evaporation from open flood basin.',
    ],
    possibleCausesAr: [
      'نقص الرطوبة في منطقة الجذور أو تبخر سريع من حوض الري المكشوف.',
    ],
    recommendedActions: [
      'Apply mulch around the palm basin to reduce soil evaporation.',
      'Verify pump pressure and run irrigation early morning or after sunset.',
    ],
    recommendedActionsAr: [
      'أضف نشارة عضوية حول حوض النخلة لتقليل تبخر رطوبة التربة.',
      'تحقق من ضغط المضخة وشغّل الري في الصباح الباكر أو بعد الغروب.',
    ],
    adviceEn:
      'Frond curling suggests midday water stress. Irrigate during cooler hours and add organic mulch to hold moisture around the roots.',
    adviceAr:
      'التفاف الخوص يشير إلى إجهاد مائي خلال حر الظهيرة. يُنصح بالري في الصباح الباكر أو المساء وإضافة نشارة عضوية لحفظ الرطوبة.',
    accentColor: '#EA580C',
  },
  {
    daysAgo: 18,
    latOffset: -0.041,
    lonOffset: -0.055,
    aiIssue: 'yellowing fronds',
    aiSeverity: 'medium',
    aiConfidence: 74,
    needsExpert: false,
    symptoms: ['yellowing fronds', 'dried tips'],
    observations: [
      'Interveinal yellowing spreading across mid-level fronds with scorched margins.',
    ],
    observationsAr: [
      'اصفرار بين العروق يمتد على السعف المتوسط مع احتراق في الحواف.',
    ],
    possibleCauses: [
      'Salt accumulation in the root zone or potassium/magnesium imbalance.',
    ],
    possibleCausesAr: [
      'تراكم الأملاح في منطقة الجذور أو اختلال توازن البوتاسيوم والمغنيسيوم.',
    ],
    recommendedActions: [
      'Test irrigation water electrical conductivity (EC) and soil salinity.',
      'Schedule a controlled leaching cycle if salt crust is visible.',
    ],
    recommendedActionsAr: [
      'افحص ملوحة مياه الري (EC) وملوحة التربة حول النخلة.',
      'جدول رية غسيل خفيفة ومحكومة إذا ظهرت قشرة ملحية على التربة.',
    ],
    adviceEn:
      'Mid-canopy yellowing and scorched margins can point to soil salinity or nutrient stress. Check water salinity and consult your local agriculture specialist.',
    adviceAr:
      'الاصفرار في السعف الأوسط مع احتراق الحواف قد يدل على ملوحة التربة أو نقص العناصر. افحص ملوحة مياه الري واستشر المختص الزراعي.',
    accentColor: '#EA580C',
  },
  {
    daysAgo: 21,
    latOffset: 0.025,
    lonOffset: -0.068,
    aiIssue: 'healthy',
    aiSeverity: 'low',
    aiConfidence: 89,
    needsExpert: false,
    symptoms: [],
    observations: [
      'Balanced crown symmetry, healthy leaflet turgor, and intact trunk surface.',
    ],
    observationsAr: [
      'تناسق متوازن في القمة وحيوية جيدة للخوص وسطح جذع سليم.',
    ],
    possibleCauses: ['No pest or stress indicators visible.'],
    possibleCausesAr: ['لا توجد مؤشرات واضحة على آفات أو إجهاد.'],
    recommendedActions: [
      'Maintain current drip schedule and keep trunk base free of weeds.',
    ],
    recommendedActionsAr: [
      'حافظ على جدول التنقيط الحالي وأبقِ قاعدة الجذع خالية من الأعشاب.',
    ],
    adviceEn:
      'No early warning signs found. Continue regular checks and keep the palm basin clean.',
    adviceAr:
      'لم يتم رصد علامات إنذار مبكر. واصل الفحص الدوري وحافظ على نظافة حوض النخلة.',
    accentColor: '#1F6B43',
  },
  {
    daysAgo: 24,
    latOffset: -0.068,
    lonOffset: 0.019,
    aiIssue: 'dust mites',
    aiSeverity: 'medium',
    aiConfidence: 75,
    needsExpert: false,
    symptoms: ['yellowing fronds', 'dried tips'],
    observations: [
      'Silvery dust film and speckled discolouration along lower-mid pinnae.',
    ],
    observationsAr: [
      'طبقة غبارية فضية وتبقع لوني على طول خوص السعف السفلي والأوسط.',
    ],
    possibleCauses: [
      'Dust mite feeding accelerated by warm dry winds.',
    ],
    possibleCausesAr: [
      'تغذية حلم الغبار المتسارعة بسبب الرياح الجافة الدافئة.',
    ],
    recommendedActions: [
      'Inspect neighbouring palms on the windward edge of the plot.',
      'Discuss targeted sulfur or organic treatment options with an extension officer.',
    ],
    recommendedActionsAr: [
      'افحص النخيل المجاور على الحافة المواجهة للرياح في المزرعة.',
      'ناقش خيارات المعاملة العضوية أو الكبريت الموضعي مع المرشد الزراعي.',
    ],
    adviceEn:
      'Speckled dust film suggests early dust mite pressure along windward rows. Check adjacent trees and consult an agricultural advisor before spraying.',
    adviceAr:
      'الطبقة الغبارية المبقّعة تشير إلى بداية نشاط حلم الغبار في الصفوف المواجهة للرياح. تفقد الأشجار المجاورة واستشر المرشد الزراعي.',
    accentColor: '#EA580C',
  },
  {
    daysAgo: 27,
    latOffset: 0.055,
    lonOffset: 0.052,
    aiIssue: 'water stress',
    aiSeverity: 'medium',
    aiConfidence: 78,
    needsExpert: false,
    symptoms: ['wilting or drooping fronds'],
    observations: [
      'Several outer fronds sagging slightly with pale dry rachis.',
    ],
    observationsAr: [
      'تدلي طفيف لعدة سعفات خارجية مع جفاف وبهتان في العرجون.',
    ],
    possibleCauses: [
      'Missed irrigation cycle or high evaporative demand on sandy soil.',
    ],
    possibleCausesAr: [
      'فوات دورة ري أو ارتفاع معدل التبخر في التربة الرملية.',
    ],
    recommendedActions: [
      'Check main valve timer and split daily irrigation into two shorter pulses on sandy soil.',
    ],
    recommendedActionsAr: [
      'تحقق من مؤقت الصمام الرئيسي وقسّم الري اليومي إلى دفعتين أقصر في التربة الرملية.',
    ],
    adviceEn:
      'Mild drooping indicates uneven soil moisture on sandy ground. Consider splitting daily drip irrigation into morning and evening pulses.',
    adviceAr:
      'ارتخاء السعف الخارجي يشير إلى تذبذب الرطوبة في التربة الرملية. يُنصح بتقسيم الري بالتنقيط إلى دفعتين صباحية ومسائية.',
    accentColor: '#EA580C',
  },
  {
    daysAgo: 29,
    latOffset: -0.031,
    lonOffset: 0.062,
    aiIssue: 'healthy',
    aiSeverity: 'low',
    aiConfidence: 93,
    needsExpert: false,
    symptoms: [],
    observations: [
      'Dense green canopy and clean offshoot collar with no sap marks.',
    ],
    observationsAr: [
      'تاج أخضر كثيف وطوق فسائل نظيف خالٍ من آثار العصارة.',
    ],
    possibleCauses: ['Healthy palm condition.'],
    possibleCausesAr: ['حالة نخلة سليمة وصحية.'],
    recommendedActions: [
      'Continue smart ET0 irrigation scheduling and monthly trunk inspections.',
    ],
    recommendedActionsAr: [
      'استمر في جدولة الري الذكي حسب البخر نتح وفحص الجذع شهرياً.',
    ],
    adviceEn:
      'Palm looks vigorous and stress-free. Keep tracking daily ET0 water needs to avoid over-watering.',
    adviceAr:
      'تبدو النخلة بحالة نشطة وخالية من الإجهاد. استمر في متابعة احتياجات الري اليومية لتفادي الإفراط في المياه.',
    accentColor: '#1F6B43',
  },
];

export function generateDemoPalmReports(params: {
  farmId: string;
  farmLatitude: number;
  farmLongitude: number;
  now?: Date;
}): DemoReportSeed[] {
  const { farmId, farmLatitude, farmLongitude, now = new Date() } = params;

  return DEMO_REPORT_TEMPLATES.map((tpl, idx) => {
    const createdAtDate = new Date(now);
    createdAtDate.setHours(10, 30, 0, 0);
    createdAtDate.setDate(createdAtDate.getDate() - tpl.daysAgo);

    return {
      demoIndex: idx + 1,
      farmId,
      createdAtDate,
      thumbnail: createDemoPalmThumbnailDataUri(tpl.accentColor),
      symptoms: tpl.symptoms,
      aiIssue: tpl.aiIssue,
      aiSeverity: tpl.aiSeverity,
      aiConfidence: tpl.aiConfidence,
      aiAdvice: `${tpl.adviceEn}\n\n${tpl.adviceAr}`,
      latitude: clampCoordinate(farmLatitude + tpl.latOffset, -90, 90),
      longitude: clampCoordinate(farmLongitude + tpl.lonOffset, -180, 180),
      isDemo: true,
      needsExpert: tpl.needsExpert,
      observations: tpl.observations,
      observationsAr: tpl.observationsAr,
      possibleCauses: tpl.possibleCauses,
      possibleCausesAr: tpl.possibleCausesAr,
      recommendedActions: tpl.recommendedActions,
      recommendedActionsAr: tpl.recommendedActionsAr,
      adviceEn: tpl.adviceEn,
      adviceAr: tpl.adviceAr,
    };
  });
}

export function isDemoRecord(data: Record<string, unknown> | undefined | null): boolean {
  return Boolean(data && data.isDemo === true);
}

