'use client';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { getQueryClient } from '@/api/query-client';
import { routes } from '@/config/routes';
import { meQueryKey } from '@/entities/user/api/me-query';
import { AppForm } from '@/ui/app-form';
import { EmailField } from '@/ui/email-field';
import { PasswordField } from '@/ui/password-field';
import { TextField } from '@/ui/text-field';
import { AUTH_MESSAGES } from '../config/auth-messages';
import { type RegisterValues, registerSchema } from '../model/auth-schemas';

export function RegisterForm() {
  const router = useRouter();

  async function register(values: RegisterValues) {
    const user = unwrap(await apiClient.POST('/api/v1/auth/register', { body: values }));
    getQueryClient().setQueryData(meQueryKey, user);
    toast.success(`Welcome, ${user.displayName}!`);
    router.replace(routes.home);
  }

  return (
    <AppForm
      schema={registerSchema}
      defaultValues={{ displayName: '', email: '', password: '' }}
      onSubmit={register}
      errors={{ messages: AUTH_MESSAGES, fieldCodes: { EMAIL_TAKEN: 'email' } }}
      submitLabel="Create account"
    >
      {(form) => (
        <>
          <TextField control={form.control} name="displayName" label="Name" autoComplete="name" />
          <EmailField control={form.control} />
          <PasswordField
            control={form.control}
            autoComplete="new-password"
            description="At least 15 characters. A short sentence works well."
          />
        </>
      )}
    </AppForm>
  );
}
