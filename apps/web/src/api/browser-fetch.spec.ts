import { describe, expect, it, vi } from 'vitest';
import { createBrowserFetch } from './browser-fetch';

const url = (path: string) => `http://localhost${path}`;

function setup(refreshOk: boolean) {
  let accessValid = false;
  const fetch = vi.fn(async (input: RequestInfo | URL) => {
    const path = typeof input === 'string' ? input : new URL((input as Request).url).pathname;
    if (path === '/api/v1/auth/refresh') {
      await Promise.resolve();
      accessValid = refreshOk;
      return new Response(null, { status: refreshOk ? 204 : 401 });
    }
    return new Response(null, { status: accessValid ? 200 : 401 });
  });
  const onSessionExpired = vi.fn();
  const browserFetch = createBrowserFetch({ fetch, readCsrfToken: () => 'csrf', onSessionExpired });
  const refreshCalls = () =>
    fetch.mock.calls.filter(([input]) => input === '/api/v1/auth/refresh').length;
  return { browserFetch, fetch, onSessionExpired, refreshCalls };
}

describe('createBrowserFetch', () => {
  it('runs one refresh for 5 parallel 401s, then retries each request once', async () => {
    const { browserFetch, fetch, refreshCalls } = setup(true);

    const responses = await Promise.all(
      Array.from({ length: 5 }, () => browserFetch(new Request(url('/api/v1/auth/me')))),
    );

    expect(responses.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(refreshCalls()).toBe(1);
    expect(fetch).toHaveBeenCalledTimes(11);
  });

  it('gives up when the refresh fails: no retry, session-expired callback once per request', async () => {
    const { browserFetch, fetch, onSessionExpired } = setup(false);

    const response = await browserFetch(new Request(url('/api/v1/auth/me')));

    expect(response.status).toBe(401);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('sends the CSRF header on unsafe methods', async () => {
    const { browserFetch, fetch } = setup(true);

    await browserFetch(new Request(url('/api/v1/auth/logout'), { method: 'POST' }));

    expect((fetch.mock.calls[0]![0] as Request).headers.get('X-CSRF-Token')).toBe('csrf');
  });
});
