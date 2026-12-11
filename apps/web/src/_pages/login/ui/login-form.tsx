'use client';

import { useRouter } from 'next/navigation';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { getQueryClient } from '@/api/query-client';
import { routes } from '@/config/routes';
import { meQueryKey } from '@/entities/user/api/me-query';
import { AppForm } from '@/ui/app-form';
import { EmailField } from '@/ui/email-field';
import { PasswordField } from '@/ui/password-field';
import { AUTH_MESSAGES } from '../config/auth-messages';
import { type LoginValues, loginSchema } from '../model/auth-schemas';
import { DemoAccounts } from './demo-accounts';

export function LoginForm() {
  const router = useRouter();

  async function logIn(values: LoginValues) {
    const user = unwrap(await apiClient.POST('/api/v1/auth/login', { body: values }));
    getQueryClient().setQueryData(meQueryKey, user);
    router.replace(routes.home);
  }

  return (
    <div className="space-y-6">
      <AppForm
        schema={loginSchema}
        defaultValues={{ email: '', password: '' }}
        onSubmit={logIn}
        errors={{ messages: AUTH_MESSAGES }}
        submitLabel="Log in"
        footer={(form) => (
          <DemoAccounts
            onPick={(email, password) => {
              form.clearErrors();
              form.setValue('email', email);
              form.setValue('password', password);
            }}
          />
        )}
      >
        {(form) => (
          <>
            <EmailField control={form.control} />
            <PasswordField control={form.control} autoComplete="current-password" />
          </>
        )}
      </AppForm>
    </div>
  );
}
