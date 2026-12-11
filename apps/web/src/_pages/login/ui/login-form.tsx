'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { getQueryClient } from '@/api/query-client';
import { routes } from '@/config/routes';
import { meQueryKey } from '@/entities/user/api/me-query';
import { Button } from '@/ui/button';
import { FieldGroup } from '@/ui/field';
import { FormAlert } from '@/ui/form-alert';
import { TextField } from '@/ui/text-field';
import { showFormError } from '@/helpers/show-form-error';
import { AUTH_MESSAGES } from '../config/auth-messages';
import { type LoginValues, loginSchema } from '../model/auth-schemas';
import { DemoAccounts } from './demo-accounts';

export function LoginForm() {
  const router = useRouter();
  const form = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  async function onSubmit(values: LoginValues) {
    try {
      const user = unwrap(await apiClient.POST('/api/v1/auth/login', { body: values }));
      getQueryClient().setQueryData(meQueryKey, user);
      router.replace(routes.home);
    } catch (error) {
      showFormError(form, error, { messages: AUTH_MESSAGES });
    }
  }

  function fillDemo(email: string, password: string) {
    form.clearErrors();
    form.setValue('email', email);
    form.setValue('password', password);
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <div className="space-y-6">
      <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
        <FieldGroup>
          <FormAlert message={errors.root?.message} />
          <TextField
            control={form.control}
            name="email"
            label="Email"
            type="email"
            autoComplete="email"
          />
          <TextField
            control={form.control}
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
          />
          <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            Log in
          </Button>
        </FieldGroup>
      </form>
      <DemoAccounts onPick={fillDemo} />
    </div>
  );
}
