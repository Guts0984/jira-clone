import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from '@/api/api-error';

/**
 * Shows an API error on a React Hook Form form: field errors under their fields, everything else in the
 * form's top alert. `messages` maps error codes to friendlier text; `fieldCodes` sends a code to one field.
 */
export function showFormError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  options: { messages?: Record<string, string>; fieldCodes?: Record<string, Path<T>> } = {},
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
