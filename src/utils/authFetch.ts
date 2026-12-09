export const ID_TOKEN_REFRESH_AGE_MS = 50 * 60 * 1000; // 50 minutes
const ID_TOKEN_EXPIRY_BUFFER_MS = 10 * 60 * 1000; // Refresh if <= 10 min remaining of 60 min lifetime

export class SessionExpiredError extends Error {
  constructor(message: string = 'SESSION_EXPIRED') {
    super(message);
    this.name = 'SessionExpiredError';
  }
}

export class NetworkRequestError extends Error {
  constructor(message: string = 'NETWORK_ERROR') {
    super(message);
    this.name = 'NetworkRequestError';
  }
}

export function isIdTokenOlderThanThreshold(
  issuedAtTime: string | null | undefined,
  expirationTime?: string | null,
  nowMs: number = Date.now(),
  maxAgeMs: number = ID_TOKEN_REFRESH_AGE_MS,
): boolean {
  if (issuedAtTime) {
    const issuedMs = Date.parse(issuedAtTime);
    if (Number.isFinite(issuedMs) && nowMs - issuedMs >= maxAgeMs) {
      return true;
    }
  }
  if (expirationTime) {
    const expMs = Date.parse(expirationTime);
    if (Number.isFinite(expMs) && expMs - nowMs <= ID_TOKEN_EXPIRY_BUFFER_MS) {
      return true;
    }
  }
  return false;
}

function isAbortError(err: unknown): boolean {
  return err instanceof Error && err.name === 'AbortError';
}

export interface AuthenticatedFetchOptions {
  url: string;
  init?: RequestInit;
  getToken: (forceRefresh: boolean) => Promise<string>;
  fetchFn?: typeof fetch;
}

export async function executeAuthenticatedFetch({
  url,
  init = {},
  getToken,
  fetchFn = fetch,
}: AuthenticatedFetchOptions): Promise<Response> {
  const sendWithToken = async (token: string): Promise<Response> => {
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    try {
      return await fetchFn(url, { ...init, headers });
    } catch (err) {
      if (isAbortError(err)) {
        throw err;
      }
      throw new NetworkRequestError();
    }
  };

  const token = await getToken(false);
  const firstResponse = await sendWithToken(token);

  if (firstResponse.status !== 401) {
    return firstResponse;
  }

  const refreshedToken = await getToken(true);
  const retryResponse = await sendWithToken(refreshedToken);

  if (retryResponse.status === 401) {
    throw new SessionExpiredError();
  }

  return retryResponse;
}
