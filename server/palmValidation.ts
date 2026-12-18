export type PalmSeverity = 'low' | 'medium' | 'high';

export interface RawGeminiPalmResponse {
  issue: string;
  issue_ar?: string;
  severity: PalmSeverity;
  confidence: number;
  observations: string[];
  observations_ar?: string[];
  possible_causes: string[];
  possible_causes_ar?: string[];
  recommended_actions: string[];
  recommended_actions_ar?: string[];
  needs_expert: boolean;
  advice_ar: string;
  advice_en: string;
}

export interface ValidatedPalmAnalysis {
  earlyWarningOnly: true;
  issue: string;
  issue_ar: string;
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

const VALID_SEVERITIES = new Set<string>(['low', 'medium', 'high']);

function isNonEmptyString(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

function isStringArray(val: unknown): val is string[] {
  return Array.isArray(val) && val.every((item) => typeof item === 'string');
}

function normalizeOptionalStringArray(val: unknown): string[] {
  if (!isStringArray(val)) {
    return [];
  }
  return val.map((s) => s.trim()).filter(Boolean);
}

export function stripMarkdownCodeFence(rawText: string): string {
  const withoutFences = rawText
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  const firstBrace = withoutFences.indexOf('{');
  if (firstBrace === -1) {
    return withoutFences;
  }

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = firstBrace; i < withoutFences.length; i++) {
    const ch = withoutFences[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return withoutFences.slice(firstBrace, i + 1).trim();
      }
    }
  }

  const lastBrace = withoutFences.lastIndexOf('}');
  if (lastBrace > firstBrace) {
    return withoutFences.slice(firstBrace, lastBrace + 1).trim();
  }

  return withoutFences.slice(firstBrace).trim();
}

export function validateAndFormatPalmAnalysis(rawText: string): ValidatedPalmAnalysis {
  if (!isNonEmptyString(rawText)) {
    throw new Error('Empty response from image analysis model.');
  }

  const cleaned = stripMarkdownCodeFence(rawText);
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('Model response was not valid JSON.');
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Model response JSON must be an object.');
  }

  const obj = parsed as Record<string, unknown>;

  if (!isNonEmptyString(obj.issue)) {
    throw new Error('Missing or invalid "issue" field.');
  }
  if (typeof obj.severity !== 'string' || !VALID_SEVERITIES.has(obj.severity)) {
    throw new Error('Missing or invalid "severity" field.');
  }
  if (
    typeof obj.confidence !== 'number' ||
    !Number.isFinite(obj.confidence) ||
    obj.confidence < 0 ||
    obj.confidence > 1
  ) {
    throw new Error('Field "confidence" must be a number between 0.0 and 1.0.');
  }
  if (!isStringArray(obj.observations)) {
    throw new Error('Field "observations" must be an array of strings.');
  }
  if (!isStringArray(obj.possible_causes)) {
    throw new Error('Field "possible_causes" must be an array of strings.');
  }
  if (!isStringArray(obj.recommended_actions)) {
    throw new Error('Field "recommended_actions" must be an array of strings.');
  }

  const observationsAr = normalizeOptionalStringArray(obj.observations_ar);
  const possibleCausesAr = normalizeOptionalStringArray(obj.possible_causes_ar);
  const recommendedActionsAr = normalizeOptionalStringArray(obj.recommended_actions_ar);

  if (typeof obj.needs_expert !== 'boolean') {
    throw new Error('Field "needs_expert" must be a boolean.');
  }
  if (!isNonEmptyString(obj.advice_ar)) {
    throw new Error('Missing or invalid "advice_ar" field.');
  }
  if (!isNonEmptyString(obj.advice_en)) {
    throw new Error('Missing or invalid "advice_en" field.');
  }

  const issueAr = typeof obj.issue_ar === 'string' ? obj.issue_ar.trim() : '';

  return {
    earlyWarningOnly: true,
    issue: obj.issue.trim(),
    issue_ar: issueAr,
    severity: obj.severity as PalmSeverity,
    confidencePercent: Math.round(obj.confidence * 100),
    observations: obj.observations.map((s) => s.trim()).filter(Boolean),
    observations_ar: observationsAr,
    possible_causes: obj.possible_causes.map((s) => s.trim()).filter(Boolean),
    possible_causes_ar: possibleCausesAr,
    recommended_actions: obj.recommended_actions.map((s) => s.trim()).filter(Boolean),
    recommended_actions_ar: recommendedActionsAr,
    needs_expert: obj.needs_expert,
    advice_ar: obj.advice_ar.trim(),
    advice_en: obj.advice_en.trim(),
  };
}
