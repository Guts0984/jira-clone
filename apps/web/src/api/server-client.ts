import 'server-only';

import type { paths } from '@app/contracts';
import { cookies } from 'next/headers';
import createClient from 'openapi-fetch';
import { loadServerEnv } from '@/config/env';

const FORWARDED_COOKIES = ['access_token'];

export async function getServerApiClient() {
  const jar = await cookies();
  const cookie = FORWARDED_COOKIES.flatMap((name) => {
    const value = jar.get(name)?.value;
    return value ? [`${name}=${encodeURIComponent(value)}`] : [];
  }).join('; ');

  return createClient<paths>({
    baseUrl: loadServerEnv().API_INTERNAL_URL,
    headers: cookie ? { cookie } : {},
    cache: 'no-store',
    redirect: 'error',
  });
}
