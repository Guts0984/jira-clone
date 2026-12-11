'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { routes } from '@/config/routes';
import { logIn } from '@/entities/user/api/auth-api';
import { meQueryKey } from '@/entities/user/api/me-query';
import { AppForm } from '@/ui/app-form';
import { EmailField } from '@/ui/email-field';
import { PasswordField } from '@/ui/password-field';
import { AUTH_MESSAGES } from '../config/auth-messages';
import { type LoginValues, loginSchema } from '../model/auth-schemas';
import { DemoAccounts } from './demo-accounts';

export function LoginForm() {
  const router = useRouter();
  const queryClient = useQueryClient();

  async function submit(values: LoginValues) {
    const user = await logIn(values);
    queryClient.setQueryData(meQueryKey, user);
    router.replace(routes.home);
  }

  return (
    <div className="space-y-6">
      <AppForm
        schema={loginSchema}
        defaultValues={{ email: '', password: '' }}
        onSubmit={submit}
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
