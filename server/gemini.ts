import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type, type GenerateContentConfig } from '@google/genai';
import {
  GEMINI_USER_MESSAGES,
  GeminiTimeoutError,
  classifyGeminiError,
  isTransientRetryable,
  withTransientRetry,
} from './geminiErrors.ts';
import {
  ImagePayloadValidationError,
  parseAndValidateImagePayload,
} from './imageValidation.ts';
import { validateAndFormatPalmAnalysis, type ValidatedPalmAnalysis } from './palmValidation.ts';
import { SlidingWindowRateLimiter } from './rateLimit.ts';

const PALM_ANALYSIS_SYSTEM_INSTRUCTION = `You are an assistant helping date palm farmers in the UAE spot early signs of pest damage or plant stress.
You will receive a photo of a palm tree or crop and optional symptoms reported by the farmer.

Look for visible signs such as: wilting or drooping fronds, yellowing or browning fronds, a collapsed crown,
oozing brown liquid from the trunk or crown, chewed fibre or sawdust-like material, holes in the trunk,
leaf spots, scale insects, dust mites, or signs of water stress or salt damage.

Rules:
- You give an EARLY WARNING, not a confirmed diagnosis. Many causes (such as red palm weevil) cannot be confirmed from a photo.
- If the image is not a plant, is too blurry, or shows nothing useful, say so and set "issue" to "unclear".
- Never invent details that are not visible. If unsure, lower the confidence (between 0.0 and 1.0).
- For possible red palm weevil signs, set "needs_expert" to true and always advise contacting the local agriculture authority for inspection.
- Keep advice practical, concise, and safe. Do not recommend specific chemical doses.
- Provide "issue_ar" as a short Arabic translation of "issue".
- Provide 1 to 4 concise items in each observation/cause/action array, and mirror them item-for-item in the matching Arabic arrays (observations_ar, possible_causes_ar, recommended_actions_ar).`;

const PALM_ANALYSIS_RESPONSE_SCHEMA: GenerateContentConfig['responseSchema'] = {
  type: Type.OBJECT,
  properties: {
    issue: {
      type: Type.STRING,
      description: "Short name of the most likely issue, or 'healthy', or 'unclear'.",
    },
    issue_ar: {
      type: Type.STRING,
      description: 'Short Arabic translation of the "issue" field.',
    },
    severity: {
      type: Type.STRING,
      enum: ['low', 'medium', 'high'],
      description: 'Severity level of the detected issue.',
    },
    confidence: {
      type: Type.NUMBER,
      description: 'Confidence score from 0.0 to 1.0.',
    },
    observations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Short English list of visible findings in the photo.',
    },
    observations_ar: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Simple Arabic translations of observations, matching item by item.',
    },
    possible_causes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Short English list of possible causes.',
    },
    possible_causes_ar: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Simple Arabic translations of possible_causes, matching item by item.',
    },
    recommended_actions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Short English list of practical next steps.',
    },
    recommended_actions_ar: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Simple Arabic translations of recommended_actions, matching item by item.',
    },
    needs_expert: {
      type: Type.BOOLEAN,
      description: 'True if urgent inspection by a local agriculture specialist is needed.',
    },
    advice_ar: {
      type: Type.STRING,
      description: 'Main early-warning advice in simple Arabic.',
    },
    advice_en: {
      type: Type.STRING,
      description: 'Main early-warning advice in simple English.',
    },
  },
  required: [
    'issue',
    'issue_ar',
    'severity',
    'confidence',
    'observations',
    'observations_ar',
    'possible_causes',
    'possible_causes_ar',
    'recommended_actions',
    'recommended_actions_ar',
    'needs_expert',
    'advice_ar',
    'advice_en',
  ],
};

const ANALYZE_RATE_LIMITER = new SlidingWindowRateLimiter(10, 60_000);
const MAX_PARSE_ATTEMPTS = 2;
const GEMINI_CALL_TIMEOUT_MS = 45_000;
const SERVER_ANALYSIS_BUDGET_MS = 105_000;
const PRIMARY_PALM_MODEL = 'gemini-4-hydrogen';
const FALLBACK_PALM_MODEL = 'gemini-3.1-flash-lite';

interface AnalyzePalmRequestBody {
  imageBase64?: unknown;
  mimeType?: unknown;
  symptoms?: unknown;
}

class PalmResponseValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PalmResponseValidationError';
  }
}

function getGeminiClient(): GoogleGenAI {
  const rawKey = process.env.GEMINI_API_KEY;
  const apiKey = typeof rawKey === 'string' ? rawKey.trim() : '';
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callGenerateContentTimed(
  ai: GoogleGenAI,
  model: typeof PRIMARY_PALM_MODEL | typeof FALLBACK_PALM_MODEL,
  mimeType: string,
  cleanBase64: string,
  promptText: string,
  baseConfig: GenerateContentConfig,
  deadlineMs: number,
) {
  const remainingBudgetMs = deadlineMs - Date.now();
  if (remainingBudgetMs < 1500) {
    throw new GeminiTimeoutError(
      `Insufficient server time budget remaining (${remainingBudgetMs}ms) before calling ${model}.`,
    );
  }

  const callTimeoutMs = Math.min(GEMINI_CALL_TIMEOUT_MS, remainingBudgetMs);
  const callController = new AbortController();
  let timedOut = false;
  const callTimeoutId = setTimeout(() => {
    timedOut = true;
    callController.abort();
  }, callTimeoutMs);

  const callStartMs = Date.now();
  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          { text: promptText },
        ],
      },
      config: {
        ...baseConfig,
        abortSignal: callController.signal,
      },
    });
    const durationMs = Date.now() - callStartMs;
    const finishReason = response.candidates?.[0]?.finishReason ?? 'UNKNOWN';
    console.log(
      `Gemini API call duration: ${JSON.stringify({
        model,
        outcome: 'ok',
        durationMs,
        finishReason,
      })}`,
    );
    return response;
  } catch (callErr) {
    const durationMs = Date.now() - callStartMs;
    const errToThrow = timedOut
      ? new GeminiTimeoutError(`Gemini API call to ${model} timed out after ${callTimeoutMs}ms`)
      : callErr;
    const errDetails = classifyGeminiError(errToThrow);
    console.log(
      `Gemini API call duration: ${JSON.stringify({
        model,
        outcome: errDetails.category,
        durationMs,
        statusCode: errDetails.statusCode,
      })}`,
    );
    throw errToThrow;
  } finally {
    clearTimeout(callTimeoutId);
  }
}

async function analyzeWithModel(
  ai: GoogleGenAI,
  model: typeof PRIMARY_PALM_MODEL | typeof FALLBACK_PALM_MODEL,
  mimeType: string,
  cleanBase64: string,
  promptText: string,
  transientMaxAttempts: number,
  transientBaseDelayMs: number,
  deadlineMs: number,
): Promise<ValidatedPalmAnalysis> {
  const config: GenerateContentConfig = {
    systemInstruction: PALM_ANALYSIS_SYSTEM_INSTRUCTION,
    maxOutputTokens: 8192,
    responseMimeType: 'application/json',
    responseSchema: PALM_ANALYSIS_RESPONSE_SCHEMA,
    ...(model === PRIMARY_PALM_MODEL
      ? { thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM } }
      : {}),
  };

  let lastValidationMessage = 'Invalid response from model.';

  for (let attempt = 1; attempt <= MAX_PARSE_ATTEMPTS; attempt++) {
    if (deadlineMs - Date.now() < 1500) {
      throw new GeminiTimeoutError(
        `Server analysis time budget exceeded during ${model} parse retry.`,
      );
    }

    const response = await withTransientRetry(
      () =>
        callGenerateContentTimed(
          ai,
          model,
          mimeType,
          cleanBase64,
          promptText,
          config,
          deadlineMs,
        ),
      {
        maxAttempts: transientMaxAttempts,
        baseDelayMs: transientBaseDelayMs,
        shouldRetryError: (err, details) =>
          !(err instanceof PalmResponseValidationError) &&
          isTransientRetryable(details) &&
          deadlineMs - Date.now() > 2500,
        onRetry: (retryAttempt, details, delayMs) => {
          console.log(
            `Gemini transient issue, retrying: ${JSON.stringify({
              model,
              retryAttempt,
              delayMs,
              category: details.category,
              statusCode: details.statusCode,
            })}`,
          );
        },
      },
    );

    const rawText = response.text ?? '';
    const finishReason = response.candidates?.[0]?.finishReason ?? 'UNKNOWN';
    const usageMetadata = response.usageMetadata ?? null;

    try {
      return validateAndFormatPalmAnalysis(rawText);
    } catch (validationError) {
      lastValidationMessage =
        validationError instanceof Error
          ? validationError.message
          : String(validationError);
      console.warn('Invalid Gemini palm analysis response:', {
        model,
        attempt,
        maxAttempts: MAX_PARSE_ATTEMPTS,
        reason: lastValidationMessage,
        finishReason,
        usageMetadata,
        rawTextLength: rawText.length,
        rawText,
      });
    }
  }

  throw new PalmResponseValidationError(lastValidationMessage);
}

function logGeminiFailure(
  level: 'info' | 'error',
  stage: 'primary' | 'fallback',
  model: string,
  details: ReturnType<typeof classifyGeminiError>,
): void {
  if (level === 'info') {
    console.log(
      `Gemini primary model fallback: ${JSON.stringify({
        stage,
        model,
        category: details.category,
        statusCode: details.statusCode,
      })}`,
    );
  } else {
    console.error(
      `Gemini API request failed: ${JSON.stringify({
        stage,
        model,
        category: details.category,
        statusCode: details.statusCode,
        errorName: details.errorName,
        errorStatus: details.errorStatus,
        errorMessage: details.errorMessage,
      })}`,
    );
  }
}

export async function handleAnalyzePalmRequest(req: Request, res: Response): Promise<void> {
  const authUid =
    typeof (res.locals.authUser as { uid?: unknown } | undefined)?.uid === 'string'
      ? (res.locals.authUser as { uid: string }).uid
      : req.ip || 'anonymous';

  const rateCheck = ANALYZE_RATE_LIMITER.check(authUid);
  if (!rateCheck.allowed) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSeconds));
    res.status(429).json({
      error: 'Too many palm photo checks in a short time. Please wait a minute and try again.',
    });
    return;
  }

  const body = (req.body ?? {}) as AnalyzePalmRequestBody;

  let parsedImage;
  try {
    parsedImage = parseAndValidateImagePayload(body.imageBase64, body.mimeType);
  } catch (err) {
    if (err instanceof ImagePayloadValidationError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    res.status(400).json({
      error: 'Unsupported image format. Please use a JPEG, PNG, or WebP photo.',
    });
    return;
  }

  const symptomsList = Array.isArray(body.symptoms)
    ? body.symptoms
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 100))
        .slice(0, 20)
    : [];

  let ai: GoogleGenAI;
  try {
    ai = getGeminiClient();
  } catch (err) {
    const details = classifyGeminiError(err);
    logGeminiFailure('error', 'primary', PRIMARY_PALM_MODEL, details);
    res.status(details.httpStatus).json({ error: details.userMessage });
    return;
  }

  const promptText =
    symptomsList.length > 0
      ? `Farmer-reported symptoms: ${symptomsList.join(', ')}. Analyze this date palm photo and return the early-warning JSON.`
      : 'No additional symptoms were selected by the farmer. Analyze this date palm photo and return the early-warning JSON.';

  const deadlineMs = Date.now() + SERVER_ANALYSIS_BUDGET_MS;

  try {
    const validated = await analyzeWithModel(
      ai,
      PRIMARY_PALM_MODEL,
      parsedImage.mimeType,
      parsedImage.cleanBase64,
      promptText,
      2,
      800,
      deadlineMs,
    );
    res.json(validated);
  } catch (primaryErr) {
    if (primaryErr instanceof PalmResponseValidationError) {
      res.status(502).json({
        error:
          'We could not verify a valid early-warning report from the photo analysis. Please try again with a clearer photo.',
      });
      return;
    }

    const primaryDetails = classifyGeminiError(primaryErr);

    if (primaryDetails.shouldFallback && deadlineMs - Date.now() > 2000) {
      logGeminiFailure('info', 'primary', PRIMARY_PALM_MODEL, primaryDetails);
      console.log(
        `Primary model ${PRIMARY_PALM_MODEL} unavailable (${primaryDetails.category}, status ${primaryDetails.statusCode}); falling back to ${FALLBACK_PALM_MODEL}.`,
      );
      try {
        const fallbackResult = await analyzeWithModel(
          ai,
          FALLBACK_PALM_MODEL,
          parsedImage.mimeType,
          parsedImage.cleanBase64,
          promptText,
          2,
          1000,
          deadlineMs,
        );
        res.json(fallbackResult);
        return;
      } catch (fallbackErr) {
        if (fallbackErr instanceof PalmResponseValidationError) {
          res.status(502).json({
            error:
              'We could not verify a valid early-warning report from the photo analysis. Please try again with a clearer photo.',
          });
          return;
        }

        const fallbackDetails = classifyGeminiError(fallbackErr);
        logGeminiFailure('error', 'fallback', FALLBACK_PALM_MODEL, fallbackDetails);
        res.status(fallbackDetails.httpStatus).json({ error: fallbackDetails.userMessage });
        return;
      }
    }

    logGeminiFailure('error', 'primary', PRIMARY_PALM_MODEL, primaryDetails);
    res.status(primaryDetails.httpStatus).json({
      error: primaryDetails.userMessage || GEMINI_USER_MESSAGES.unknown,
    });
  }
}
