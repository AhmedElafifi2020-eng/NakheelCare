import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAndFormatPalmAnalysis } from './palmValidation.ts';

test('validates JSON and converts confidence 0..1 to percentage 0..100', () => {
  const sample = JSON.stringify({
    issue: 'Possible Red Palm Weevil signs',
    severity: 'high',
    confidence: 0.74,
    observations: ['Oozing brown liquid near lower trunk', 'Chewed fibre visible'],
    possible_causes: ['Red palm weevil infestation', 'Mechanical trunk injury'],
    recommended_actions: [
      'Contact the local agriculture authority for an on-site inspection',
      'Avoid moving offshoots from this palm',
    ],
    needs_expert: true,
    advice_ar: 'تظهر علامات قد تشير إلى سوسة النخيل الحمراء. يرجى التواصل مع الجهة الزراعية المختصة للفحص الميداني.',
    advice_en: 'Early signs resemble possible red palm weevil damage. Contact your local agriculture authority for inspection.',
  });

  const result = validateAndFormatPalmAnalysis(sample);
  assert.equal(result.earlyWarningOnly, true);
  assert.equal(result.issue, 'Possible Red Palm Weevil signs');
  assert.equal(result.severity, 'high');
  assert.equal(result.confidencePercent, 74);
  assert.equal(result.needs_expert, true);
  assert.equal(result.observations.length, 2);
  assert.deepEqual(result.observations_ar, []);
  assert.deepEqual(result.possible_causes_ar, []);
  assert.deepEqual(result.recommended_actions_ar, []);
});

test('accepts Arabic arrays when provided alongside English arrays', () => {
  const sample = JSON.stringify({
    issue: 'water stress',
    issue_ar: 'إجهاد مائي',
    severity: 'medium',
    confidence: 0.81,
    observations: ['Drooping outer fronds'],
    observations_ar: ['ارتخاء السعف الخارجي'],
    possible_causes: ['Under-irrigation'],
    possible_causes_ar: ['نقص الري'],
    recommended_actions: ['Inspect drip emitters'],
    recommended_actions_ar: ['فحص نقاطات الري'],
    needs_expert: false,
    advice_ar: 'افحص نقاطات الري.',
    advice_en: 'Check your drip emitters.',
  });

  const result = validateAndFormatPalmAnalysis(sample);
  assert.equal(result.issue_ar, 'إجهاد مائي');
  assert.deepEqual(result.observations_ar, ['ارتخاء السعف الخارجي']);
  assert.deepEqual(result.possible_causes_ar, ['نقص الري']);
  assert.deepEqual(result.recommended_actions_ar, ['فحص نقاطات الري']);
});

test('rejects invalid JSON or out-of-range confidence', () => {
  assert.throws(() => validateAndFormatPalmAnalysis('not json'));
  assert.throws(() =>
    validateAndFormatPalmAnalysis(
      JSON.stringify({
        issue: 'Water stress',
        severity: 'medium',
        confidence: 85, // invalid: must be 0.0 to 1.0
        observations: ['Dried leaf tips'],
        possible_causes: ['Under-irrigation'],
        recommended_actions: ['Check drip emitters'],
        needs_expert: false,
        advice_ar: 'افحص نقاطات الري.',
        advice_en: 'Check your drip emitters.',
      }),
    ),
  );
  assert.throws(() =>
    validateAndFormatPalmAnalysis(
      JSON.stringify({
        issue: 'Water stress',
        severity: 'critical', // invalid severity enum
        confidence: 0.5,
        observations: [],
        possible_causes: [],
        recommended_actions: [],
        needs_expert: false,
        advice_ar: 'نصيحة',
        advice_en: 'Advice',
      }),
    ),
  );
});

test('strips markdown code fences and surrounding commentary around JSON', () => {
  const wrapped = `Here is the early-warning JSON report:\n\`\`\`json\n${JSON.stringify({
    issue: 'healthy',
    severity: 'low',
    confidence: 0.92,
    observations: ['Strong green crown with {no} trunk holes'],
    observations_ar: ['تاج أخضر قوي بدون ثقوب'],
    possible_causes: ['Healthy palm growth'],
    possible_causes_ar: ['نمو سليم للنخلة'],
    recommended_actions: ['Continue routine care'],
    recommended_actions_ar: ['واصل الرعاية المعتادة'],
    needs_expert: false,
    advice_ar: 'النخلة تبدو بصحة جيدة.',
    advice_en: 'The palm appears healthy.',
  })}\n\`\`\`\nPlease monitor weekly.`;

  const result = validateAndFormatPalmAnalysis(wrapped);
  assert.equal(result.issue, 'healthy');
  assert.equal(result.confidencePercent, 92);
  assert.deepEqual(result.observations_ar, ['تاج أخضر قوي بدون ثقوب']);
});

test('falls back to empty Arabic arrays when Arabic array fields are invalid', () => {
  const invalidArabic = JSON.stringify({
    issue: 'dust mites',
    severity: 'medium',
    confidence: 0.78,
    observations: ['Silvery dust film'],
    observations_ar: 'invalid-not-an-array',
    possible_causes: ['Dry windy weather'],
    possible_causes_ar: 42,
    recommended_actions: ['Inspect nearby palms'],
    recommended_actions_ar: ['فحص', 123, null],
    needs_expert: false,
    advice_ar: 'يرجى فحص النخيل المجاور.',
    advice_en: 'Inspect neighbouring palms.',
  });

  const result = validateAndFormatPalmAnalysis(invalidArabic);
  assert.equal(result.issue, 'dust mites');
  assert.deepEqual(result.observations_ar, []);
  assert.deepEqual(result.possible_causes_ar, []);
  assert.deepEqual(result.recommended_actions_ar, []);
});
