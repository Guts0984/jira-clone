'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { type DefaultValues, type FieldValues, useForm, type UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { type FormErrorOptions, showFormError } from '@/helpers/show-form-error';
import { Button } from '@/ui/button';
import { FieldGroup } from '@/ui/field';
import { FormAlert } from '@/ui/form-alert';

export type AppFormProps<T extends FieldValues> = {
  schema: z.ZodType<T, T>;
  defaultValues: DefaultValues<T>;
  values?: T;
  onSubmit: (values: T) => Promise<void>;
  onError?: (error: unknown) => Promise<void> | void;
  onSuccess?: () => void;
  onCancel?: () => void;
  errors?: FormErrorOptions<T>;
  submitLabel: string;
  children: (form: UseFormReturn<T>) => ReactNode;
  footer?: (form: UseFormReturn<T>) => ReactNode;
};

export function AppForm<T extends FieldValues>({
  schema,
  defaultValues,
  values,
  onSubmit,
  onError,
  onSuccess,
  onCancel,
  errors: errorOptions,
  submitLabel,
  children,
  footer,
}: AppFormProps<T>) {
  const form = useForm<T>({
    resolver: zodResolver(schema),
    defaultValues,
    ...(values === undefined ? {} : { values }),
  });

  async function submit(submitted: T) {
    try {
      await onSubmit(submitted);
      onSuccess?.();
    } catch (error) {
      await onError?.(error);
      showFormError(form, error, errorOptions);
    }
  }

  const { isSubmitting, errors } = form.formState;
  const submitButton = (
    <Button
      type="submit"
      disabled={isSubmitting}
      {...(onCancel ? {} : { size: 'lg' as const, className: 'w-full' })}
    >
      {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
      {submitLabel}
    </Button>
  );

  return (
    <>
      <form onSubmit={(event) => void form.handleSubmit(submit)(event)} noValidate>
        <FieldGroup>
          <FormAlert message={errors.root?.message} />
          {children(form)}
          {onCancel ? (
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={onCancel}>
                Cancel
              </Button>
              {submitButton}
            </div>
          ) : (
            submitButton
          )}
        </FieldGroup>
      </form>
      {footer?.(form)}
    </>
  );
}
