import type { paths } from '@app/contracts';
import createClient from 'openapi-fetch';
import { routes } from '@/config/routes';
import { createBrowserFetch, readCookie } from './browser-fetch';
import { getQueryClient } from './query-client';

export const apiClient = createClient<paths>({
  credentials: 'include',
  fetch: createBrowserFetch({
    readCsrfToken: () => readCookie('csrf_token'),
    onSessionExpired: () => {
      getQueryClient().clear();
      window.location.assign(routes.login);
    },
  }),
});
