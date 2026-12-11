import { API_PATHS } from './api-paths';

const NO_RETRY_PATHS: string[] = [
  API_PATHS.refresh,
  API_PATHS.login,
  API_PATHS.register,
  API_PATHS.logout,
];
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

type BrowserFetchOptions = {
  fetch?: typeof fetch;
  readCsrfToken: () => string | undefined;
  onSessionExpired: () => void;
};

export function createBrowserFetch({
  fetch: baseFetch = globalThis.fetch,
  readCsrfToken,
  onSessionExpired,
}: BrowserFetchOptions): (request: Request) => Promise<Response> {
  let refreshing: Promise<boolean> | null = null;

  function send(request: Request): Promise<Response> {
    const csrf = readCsrfToken();
    if (!SAFE_METHODS.includes(request.method) && csrf) {
      request.headers.set('X-CSRF-Token', csrf);
    }
    return baseFetch(request);
  }

  function refreshOnce(): Promise<boolean> {
    refreshing ??= baseFetch(API_PATHS.refresh, { method: 'POST', credentials: 'include' })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => {
        refreshing = null;
      });
    return refreshing;
  }

  return async (request) => {
    const retry = request.clone();
    const response = await send(request);
    if (response.status !== 401 || NO_RETRY_PATHS.includes(new URL(request.url).pathname)) {
      return response;
    }
    if (!(await refreshOnce())) {
      onSessionExpired();
      return response;
    }
    return send(retry);
  };
}

export function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  const cookie = document.cookie.split('; ').find((part) => part.startsWith(prefix));
  return cookie ? decodeURIComponent(cookie.slice(prefix.length)) : undefined;
}
