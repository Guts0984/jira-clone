'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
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
import { type RegisterValues, registerSchema } from '../model/auth-schemas';

export function RegisterForm() {
  const router = useRouter();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });

  async function onSubmit(values: RegisterValues) {
    try {
      const user = unwrap(await apiClient.POST('/api/v1/auth/register', { body: values }));
      getQueryClient().setQueryData(meQueryKey, user);
      toast.success(`Welcome, ${user.displayName}!`);
      router.replace(routes.home);
    } catch (error) {
      showFormError(form, error, { messages: AUTH_MESSAGES, fieldCodes: { EMAIL_TAKEN: 'email' } });
    }
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
      <FieldGroup>
        <FormAlert message={errors.root?.message} />
        <TextField control={form.control} name="displayName" label="Name" autoComplete="name" />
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
          autoComplete="new-password"
          description="At least 15 characters. A short sentence works well."
        />
        <Button type="submit" size="lg" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          Create account
        </Button>
      </FieldGroup>
    </form>
  );
}
