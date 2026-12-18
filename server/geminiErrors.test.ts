import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEMINI_USER_MESSAGES,
  GeminiTimeoutError,
  classifyGeminiError,
  isTransientRetryable,
  withTransientRetry,
} from './geminiErrors.ts';

test('classifies 429 RESOURCE_EXHAUSTED quota errors and enables fallback', () => {
  const err = Object.assign(
    new Error(
      '{"error":{"code":429,"message":"You exceeded your current quota","status":"RESOURCE_EXHAUSTED"}}',
    ),
    { name: 'ApiError', status: 429 },
  );

  const info = classifyGeminiError(err);
  assert.equal(info.category, 'quota');
  assert.equal(info.statusCode, 429);
  assert.equal(info.httpStatus, 429);
  assert.equal(info.shouldFallback, true);
  assert.equal(isTransientRetryable(info), false);
  assert.equal(info.userMessage, GEMINI_USER_MESSAGES.quota);
});

test('classifies 503 and 500 errors as overloaded and enables fallback', () => {
  const err503 = Object.assign(
    new Error('{"error":{"code":503,"message":"The model is overloaded","status":"UNAVAILABLE"}}'),
    { name: 'ApiError', status: 503 },
  );
  const err500 = Object.assign(new Error('Internal error encountered'), {
    name: 'ApiError',
    status: 500,
  });

  const info503 = classifyGeminiError(err503);
  assert.equal(info503.category, 'overloaded');
  assert.equal(info503.statusCode, 503);
  assert.equal(info503.shouldFallback, true);
  assert.equal(isTransientRetryable(info503), true);
  assert.equal(info503.userMessage, GEMINI_USER_MESSAGES.overloaded);

  const info500 = classifyGeminiError(err500);
  assert.equal(info500.category, 'overloaded');
  assert.equal(info500.statusCode, 500);
  assert.equal(info500.shouldFallback, true);
  assert.equal(isTransientRetryable(info500), true);
});

test('classifies invalid or missing API keys without leaking key text', () => {
  const missing = classifyGeminiError(new Error('GEMINI_API_KEY_MISSING'));
  assert.equal(missing.category, 'missing_api_key');
  assert.equal(missing.httpStatus, 503);
  assert.equal(missing.shouldFallback, false);

  const invalid = Object.assign(
    new Error(
      '{"error":{"code":400,"message":"API key not valid: AIzaSyDummySecretValue1234567890","status":"INVALID_ARGUMENT"}}',
    ),
    { name: 'ApiError', status: 400 },
  );
  const infoInvalid = classifyGeminiError(invalid);
  assert.equal(infoInvalid.category, 'invalid_api_key');
  assert.equal(infoInvalid.httpStatus, 502);
  assert.equal(infoInvalid.shouldFallback, false);
  assert.doesNotMatch(infoInvalid.errorMessage, /AIzaSyDummySecretValue1234567890/);
  assert.match(infoInvalid.errorMessage, /\[REDACTED_KEY\]/);
});

test('classifies 404 model not found and network failures specifically', () => {
  const notFound = Object.assign(
    new Error('{"error":{"code":404,"message":"Model not found","status":"NOT_FOUND"}}'),
    { name: 'ApiError', status: 404 },
  );
  const nfInfo = classifyGeminiError(notFound);
  assert.equal(nfInfo.category, 'model_not_found');
  assert.equal(nfInfo.statusCode, 404);
  assert.equal(nfInfo.shouldFallback, false);

  const netErr = new TypeError('fetch failed: ECONNRESET');
  const netInfo = classifyGeminiError(netErr);
  assert.equal(netInfo.category, 'network');
  assert.equal(netInfo.shouldFallback, false);
  assert.equal(isTransientRetryable(netInfo), true);
  assert.equal(netInfo.userMessage, GEMINI_USER_MESSAGES.network);
});

test('withTransientRetry retries 503 UNAVAILABLE with exponential backoff and succeeds', async () => {
  let calls = 0;
  const delays: number[] = [];

  const result = await withTransientRetry(
    async () => {
      calls++;
      if (calls < 3) {
        throw Object.assign(
          new Error('{"error":{"code":503,"message":"High demand","status":"UNAVAILABLE"}}'),
          { name: 'ApiError', status: 503 },
        );
      }
      return 'recovered';
    },
    {
      maxAttempts: 3,
      baseDelayMs: 500,
      sleepFn: async (ms) => {
        delays.push(ms);
      },
    },
  );

  assert.equal(result, 'recovered');
  assert.equal(calls, 3);
  assert.deepEqual(delays, [500, 1000]);
});

test('withTransientRetry skips retry on non-transient 429 quota error', async () => {
  let calls = 0;

  await assert.rejects(
    withTransientRetry(
      async () => {
        calls++;
        throw Object.assign(
          new Error('{"error":{"code":429,"message":"Quota exceeded","status":"RESOURCE_EXHAUSTED"}}'),
          { name: 'ApiError', status: 429 },
        );
      },
      {
        maxAttempts: 3,
        baseDelayMs: 500,
        sleepFn: async () => {
          throw new Error('should not sleep');
        },
      },
    ),
  );

  assert.equal(calls, 1);
});

test('classifies GeminiTimeoutError and 504 as timeout with fallback and no same-model retry', () => {
  const timeoutErr = new GeminiTimeoutError('Gemini API call to gemini-4-hydrogen timed out after 45000ms');
  const info = classifyGeminiError(timeoutErr);

  assert.equal(info.category, 'timeout');
  assert.equal(info.statusCode, 504);
  assert.equal(info.httpStatus, 504);
  assert.equal(info.shouldFallback, true);
  assert.equal(isTransientRetryable(info), false);
  assert.equal(info.userMessage, 'The analysis took too long. Please try again.');

  const etimedoutInfo = classifyGeminiError(new Error('connect ETIMEDOUT'));
  assert.equal(etimedoutInfo.category, 'timeout');
  assert.equal(etimedoutInfo.httpStatus, 504);
});


