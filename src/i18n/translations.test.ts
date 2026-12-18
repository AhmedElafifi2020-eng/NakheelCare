import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRANSLATIONS,
  formatLocalizedDate,
  formatLocalizedIsoDate,
  formatNumber,
  getLocalizedReportAdvice,
  translateIssueName,
  translateServerError,
  translateSeverityLabel,
} from './translations';

test('translates all 6 known issue names to Arabic and falls back for unknown issues', () => {
  assert.equal(translateIssueName('healthy', 'ar'), 'سليمة');
  assert.equal(translateIssueName('Water Stress', 'ar'), 'إجهاد مائي');
  assert.equal(translateIssueName('dust mites', 'ar'), 'حلم الغبار');
  assert.equal(translateIssueName('yellowing fronds', 'ar'), 'اصفرار السعف');
  assert.equal(
    translateIssueName('possible red palm weevil signs', 'ar'),
    'علامات محتملة لسوسة النخيل الحمراء',
  );
  assert.equal(translateIssueName('unclear', 'ar'), 'غير واضح');
  assert.equal(translateIssueName('Severe palm decline', 'ar'), 'تدهور شديد في النخلة');
  assert.equal(translateIssueName('Severe palm decline', 'en'), 'Severe palm decline');
  assert.equal(
    translateIssueName('Custom Fungal Spot', 'ar', 'تبقع فطري مخصص'),
    'تبقع فطري مخصص',
  );
  assert.equal(translateIssueName('Custom Fungal Spot', 'ar'), 'Custom Fungal Spot');
  assert.equal(translateIssueName('healthy', 'en'), 'healthy');
});

test('translates severity labels cleanly', () => {
  assert.equal(translateSeverityLabel('low', 'ar', 'short'), 'منخفضة');
  assert.equal(translateSeverityLabel('high', 'ar', 'full'), 'خطورة عالية');
  assert.equal(translateSeverityLabel('medium', 'en', 'short'), 'Medium');
});

test('formats Arabic dates and numbers with Western digits 0-9 only', () => {
  const formattedDate = formatLocalizedDate('2026-12-08T10:00:00Z', 'ar');
  const formattedIso = formatLocalizedIsoDate('2026-12-08', 'ar');
  const formattedNum = formatNumber(18450, 'ar');

  // Ensure Western digits appear and Eastern Arabic-Indic digits do not
  assert.match(formattedDate, /[0-9]/);
  assert.doesNotMatch(formattedDate, /[٠-٩]/);
  assert.match(formattedIso, /[0-9]/);
  assert.doesNotMatch(formattedIso, /[٠-٩]/);
  assert.match(formattedNum, /[0-9]/);
  assert.doesNotMatch(formattedNum, /[٠-٩]/);
});

test('selects Arabic or English advice cleanly from bilingual report', () => {
  const report = {
    aiAdvice: 'English advice text.\n\nنصيحة باللغة العربية.',
    adviceAr: 'نصيحة باللغة العربية.',
  };

  assert.equal(getLocalizedReportAdvice(report, 'ar'), 'نصيحة باللغة العربية.');
  assert.equal(getLocalizedReportAdvice(report, 'en'), 'English advice text.');
});

test('provides exact Arabic unclear-photo notice and translates server errors', () => {
  assert.equal(
    TRANSLATIONS.ar.check.noticeUnclearNotSaved,
    'لم يتم حفظ هذه الصورة لأنها لم تكن واضحة بما يكفي. جرّب صورة أقرب للنخلة.',
  );
  assert.equal(
    translateServerError(
      'Unable to fetch live weather data from Open-Meteo right now. Please try again.',
      'ar',
      TRANSLATIONS.ar.irrigationPage.weatherLoadErrorFallback,
    ),
    'تعذر جلب بيانات الطقس المباشرة حالياً. يرجى المحاولة مجدداً.',
  );
  assert.equal(
    translateServerError('Unknown English error', 'ar', TRANSLATIONS.ar.check.errAnalysisFailed),
    TRANSLATIONS.ar.check.errAnalysisFailed,
  );
  assert.equal(
    TRANSLATIONS.en.check.takingLongerNotice,
    'The analysis is taking longer than usual, please wait.',
  );
  assert.equal(
    TRANSLATIONS.en.check.errTimeout,
    'The analysis took too long. Please try again.',
  );
  assert.equal(
    translateServerError(
      'The analysis took too long. Please try again.',
      'ar',
      TRANSLATIONS.ar.check.errAnalysisFailed,
    ),
    TRANSLATIONS.ar.check.errTimeout,
  );
});
