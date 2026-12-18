export type GeminiErrorCategory =
  | 'missing_api_key'
  | 'invalid_api_key'
  | 'quota'
  | 'overloaded'
  | 'timeout'
  | 'model_not_found'
  | 'network'
  | 'bad_request'
  | 'unknown';

export interface GeminiErrorDetails {
  category: GeminiErrorCategory;
  statusCode: number | null;
  errorName: string;
  errorStatus: string | null;
  errorMessage: string;
  httpStatus: number;
  userMessage: string;
  shouldFallback: boolean;
}

export class GeminiTimeoutError extends Error {
  constructor(message: string = 'Gemini API call timed out') {
    super(message);
    this.name = 'GeminiTimeoutError';
  }
}

export const GEMINI_USER_MESSAGES: Record<GeminiErrorCategory, string> = {
  missing_api_key:
    'AI service is missing GEMINI_API_KEY on the server. Please add it in Settings > Secrets and redeploy.',
  invalid_api_key:
    'The Gemini API key on the server was rejected or is invalid. Please check GEMINI_API_KEY in Settings > Secrets.',
  quota:
    'Daily AI photo analysis quota exceeded (429). Please wait for the daily reset or select a billing-enabled API key in Settings > Secrets.',
  overloaded:
    'The AI vision service is temporarily overloaded or unavailable. Please try again in a few moments.',
  timeout: 'The analysis took too long. Please try again.',
  model_not_found:
    'The configured AI vision model was not found or is unavailable for this API key.',
  network:
    'The server could not reach the Gemini AI service over the network. Please try again in a moment.',
  bad_request:
    'The AI service could not process this photo request. Please try another JPEG, PNG, or WebP photo.',
  unknown:
    'The AI photo analysis service returned an unexpected error. Please check the server logs and try again.',
};

function redactPotentialSecrets(text: string): string {
  return text.replace(/AIza[0-9A-Za-z_-]{10,}/g, '[REDACTED_KEY]');
}

function tryParseGoogleErrorJson(message: string): {
  code: number | null;
  status: string | null;
  message: string | null;
} | null {
  const firstBrace = message.indexOf('{');
  if (firstBrace === -1) return null;
  try {
    const parsed = JSON.parse(message.slice(firstBrace)) as {
      error?: { code?: unknown; status?: unknown; message?: unknown };
    };
    if (!parsed || typeof parsed !== 'object' || !parsed.error) return null;
    return {
      code: typeof parsed.error.code === 'number' ? parsed.error.code : null,
      status: typeof parsed.error.status === 'string' ? parsed.error.status : null,
      message: typeof parsed.error.message === 'string' ? parsed.error.message : null,
    };
  } catch {
    return null;
  }
}

export function classifyGeminiError(err: unknown): GeminiErrorDetails {
  const errorName = err instanceof Error && err.name ? err.name : 'UnknownError';
  const rawMessage = err instanceof Error ? err.message : String(err);
  const parsedBody = tryParseGoogleErrorJson(rawMessage);

  const directStatus =
    err && typeof err === 'object' && 'status' in err && typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : null;

  const statusCode = directStatus ?? parsedBody?.code ?? null;
  const errorStatus = parsedBody?.status ?? null;
  const extractedMessage = parsedBody?.message ?? rawMessage;
  const safeMessage = redactPotentialSecrets(extractedMessage).slice(0, 600);
  const lower = `${errorName} ${errorStatus ?? ''} ${safeMessage}`.toLowerCase();

  if (rawMessage === 'GEMINI_API_KEY_MISSING') {
    return {
      category: 'missing_api_key',
      statusCode: null,
      errorName,
      errorStatus,
      errorMessage: 'GEMINI_API_KEY is missing or placeholder.',
      httpStatus: 503,
      userMessage: GEMINI_USER_MESSAGES.missing_api_key,
      shouldFallback: false,
    };
  }

  if (
    statusCode === 401 ||
    statusCode === 403 ||
    errorStatus === 'PERMISSION_DENIED' ||
    errorStatus === 'UNAUTHENTICATED' ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('invalid api key') ||
    lower.includes('permission denied')
  ) {
    return {
      category: 'invalid_api_key',
      statusCode,
      errorName,
      errorStatus,
      errorMessage: safeMessage,
      httpStatus: 502,
      userMessage: GEMINI_USER_MESSAGES.invalid_api_key,
      shouldFallback: false,
    };
  }

  if (
    statusCode === 429 ||
    errorStatus === 'RESOURCE_EXHAUSTED' ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return {
      category: 'quota',
      statusCode: statusCode ?? 429,
      errorName,
      errorStatus: errorStatus ?? 'RESOURCE_EXHAUSTED',
      errorMessage: safeMessage,
      httpStatus: 429,
      userMessage: GEMINI_USER_MESSAGES.quota,
      shouldFallback: true,
    };
  }

  if (
    err instanceof GeminiTimeoutError ||
    errorName === 'GeminiTimeoutError' ||
    statusCode === 504 ||
    errorStatus === 'DEADLINE_EXCEEDED' ||
    lower.includes('timed out') ||
    lower.includes('etimedout') ||
    lower.includes('timeout')
  ) {
    return {
      category: 'timeout',
      statusCode: statusCode ?? 504,
      errorName,
      errorStatus: errorStatus ?? 'DEADLINE_EXCEEDED',
      errorMessage: safeMessage,
      httpStatus: 504,
      userMessage: GEMINI_USER_MESSAGES.timeout,
      shouldFallback: true,
    };
  }

  if (
    statusCode === 503 ||
    statusCode === 500 ||
    statusCode === 502 ||
    errorStatus === 'UNAVAILABLE' ||
    errorStatus === 'INTERNAL' ||
    lower.includes('overloaded') ||
    lower.includes('service unavailable')
  ) {
    return {
      category: 'overloaded',
      statusCode,
      errorName,
      errorStatus,
      errorMessage: safeMessage,
      httpStatus: 503,
      userMessage: GEMINI_USER_MESSAGES.overloaded,
      shouldFallback: true,
    };
  }

  if (
    statusCode === 404 ||
    errorStatus === 'NOT_FOUND' ||
    (lower.includes('model') && lower.includes('not found'))
  ) {
    return {
      category: 'model_not_found',
      statusCode: statusCode ?? 404,
      errorName,
      errorStatus: errorStatus ?? 'NOT_FOUND',
      errorMessage: safeMessage,
      httpStatus: 502,
      userMessage: GEMINI_USER_MESSAGES.model_not_found,
      shouldFallback: false,
    };
  }

  if (
    lower.includes('fetch failed') ||
    lower.includes('econnrefused') ||
    lower.includes('enotfound') ||
    lower.includes('econnreset') ||
    lower.includes('network') ||
    lower.includes('socket hang up') ||
    errorName === 'AbortError'
  ) {
    return {
      category: 'network',
      statusCode,
      errorName,
      errorStatus,
      errorMessage: safeMessage,
      httpStatus: 502,
      userMessage: GEMINI_USER_MESSAGES.network,
      shouldFallback: false,
    };
  }

  if (statusCode === 400 || errorStatus === 'INVALID_ARGUMENT') {
    return {
      category: 'bad_request',
      statusCode: 400,
      errorName,
      errorStatus: errorStatus ?? 'INVALID_ARGUMENT',
      errorMessage: safeMessage,
      httpStatus: 400,
      userMessage: GEMINI_USER_MESSAGES.bad_request,
      shouldFallback: false,
    };
  }

  return {
    category: 'unknown',
    statusCode,
    errorName,
    errorStatus,
    errorMessage: safeMessage,
    httpStatus: 502,
    userMessage: GEMINI_USER_MESSAGES.unknown,
    shouldFallback: false,
  };
}

export function isTransientRetryable(details: GeminiErrorDetails): boolean {
  return details.category === 'overloaded' || details.category === 'network';
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface TransientRetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  sleepFn?: (ms: number) => Promise<void>;
  shouldRetryError?: (err: unknown, details: GeminiErrorDetails) => boolean;
  onRetry?: (attempt: number, details: GeminiErrorDetails, delayMs: number) => void;
}

export async function withTransientRetry<T>(
  fn: () => Promise<T>,
  options: TransientRetryOptions = {},
): Promise<T> {
  const maxAttempts = Math.max(1, options.maxAttempts ?? 2);
  const baseDelayMs = Math.max(0, options.baseDelayMs ?? 900);
  const sleepFn = options.sleepFn ?? defaultSleep;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      const details = classifyGeminiError(err);
      const canRetry =
        attempt < maxAttempts &&
        (options.shouldRetryError
          ? options.shouldRetryError(err, details)
          : isTransientRetryable(details));

      if (!canRetry) {
        throw err;
      }

      const delayMs = Math.round(baseDelayMs * Math.pow(2, attempt - 1));
      options.onRetry?.(attempt, details, delayMs);
      if (delayMs > 0) {
        await sleepFn(delayMs);
      }
    }
  }

  throw new Error('Retry loop exited unexpectedly');
}

