import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from '@/api/api-error';

export type FormErrorOptions<T extends FieldValues> = {
  messages?: Record<string, string>;
  fieldCodes?: Record<string, Path<T>>;
};

export function showFormError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  options: FormErrorOptions<T> = {},
): void {
  if (!(error instanceof ApiError)) {
    form.setError('root', {
      message: 'Could not reach the server. Check your connection and try again.',
    });
    return;
  }
  const field = options.fieldCodes?.[error.code];
  if (field !== undefined) {
    form.setError(
      field,
      { message: options.messages?.[error.code] ?? error.message },
      { shouldFocus: true },
    );
    return;
  }
  if (error.code === 'VALIDATION_FAILED' && Array.isArray(error.details)) {
    for (const detail of error.details as { field: string; message: string }[]) {
      form.setError(detail.field as Path<T>, { message: detail.message });
    }
    return;
  }
  const known = options.messages?.[error.code];
  form.setError('root', {
    message: known ?? `${error.message}${error.requestId ? ` (ref ${error.requestId})` : ''}`,
  });
}
