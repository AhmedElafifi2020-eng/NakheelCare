import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ID_TOKEN_REFRESH_AGE_MS,
  NetworkRequestError,
  SessionExpiredError,
  executeAuthenticatedFetch,
  isIdTokenOlderThanThreshold,
} from './authFetch.ts';

test('isIdTokenOlderThanThreshold detects tokens >= 50 minutes old or <= 10 minutes before expiry', () => {
  const now = Date.parse('2026-12-08T12:00:00Z');
  const issued49MinAgo = new Date(now - 49 * 60 * 1000).toISOString();
  const issued50MinAgo = new Date(now - ID_TOKEN_REFRESH_AGE_MS).toISOString();
  const issued55MinAgo = new Date(now - 55 * 60 * 1000).toISOString();
  const expiresIn15Min = new Date(now + 15 * 60 * 1000).toISOString();
  const expiresIn9Min = new Date(now + 9 * 60 * 1000).toISOString();

  assert.equal(isIdTokenOlderThanThreshold(issued49MinAgo, expiresIn15Min, now), false);
  assert.equal(isIdTokenOlderThanThreshold(issued50MinAgo, expiresIn15Min, now), true);
  assert.equal(isIdTokenOlderThanThreshold(issued55MinAgo, expiresIn15Min, now), true);
  assert.equal(isIdTokenOlderThanThreshold(issued49MinAgo, expiresIn9Min, now), true);
  assert.equal(isIdTokenOlderThanThreshold(null, null, now), false);
});

test('retries once with force-refreshed token on 401 and succeeds if retry is 200', async () => {
  const tokenCalls: boolean[] = [];
  const authHeaders: string[] = [];

  const response = await executeAuthenticatedFetch({
    url: '/api/analyze-palm',
    init: { method: 'POST' },
    getToken: async (forceRefresh) => {
      tokenCalls.push(forceRefresh);
      return forceRefresh ? 'fresh-token' : 'stale-token';
    },
    fetchFn: async (_url, init) => {
      const headers = new Headers(init?.headers);
      authHeaders.push(headers.get('Authorization') ?? '');
      if (authHeaders.length === 1) {
        return new Response(JSON.stringify({ error: 'expired' }), { status: 401 });
      }
      return new Response(JSON.stringify({ issue: 'healthy' }), { status: 200 });
    },
  });

  assert.equal(response.status, 200);
  assert.deepEqual(tokenCalls, [false, true]);
  assert.deepEqual(authHeaders, ['Bearer stale-token', 'Bearer fresh-token']);
});

test('throws SessionExpiredError (not NetworkRequestError) if 401 persists after force-refresh', async () => {
  await assert.rejects(
    () =>
      executeAuthenticatedFetch({
        url: '/api/weather',
        getToken: async (forceRefresh) => (forceRefresh ? 'still-bad' : 'old'),
        fetchFn: async () => new Response('unauthorized', { status: 401 }),
      }),
    (err) => err instanceof SessionExpiredError && err.message === 'SESSION_EXPIRED',
  );
});

test('throws NetworkRequestError only when fetch rejects at the network level', async () => {
  await assert.rejects(
    () =>
      executeAuthenticatedFetch({
        url: '/api/analyze-palm',
        getToken: async () => 'valid-token',
        fetchFn: async () => {
          throw new TypeError('Failed to fetch');
        },
      }),
    (err) => err instanceof NetworkRequestError,
  );
});

test('returns HTTP 500 server responses without misclassifying as NetworkRequestError', async () => {
  const res = await executeAuthenticatedFetch({
    url: '/api/analyze-palm',
    getToken: async () => 'valid-token',
    fetchFn: async () => new Response(JSON.stringify({ error: 'Server busy' }), { status: 500 }),
  });
  assert.equal(res.status, 500);
});

test('rethrows AbortError directly without turning it into NetworkRequestError', async () => {
  const abortErr = new Error('The operation was aborted');
  abortErr.name = 'AbortError';

  await assert.rejects(
    () =>
      executeAuthenticatedFetch({
        url: '/api/weather',
        getToken: async () => 'valid-token',
        fetchFn: async () => {
          throw abortErr;
        },
      }),
    (err) => err instanceof Error && err.name === 'AbortError',
  );
});
