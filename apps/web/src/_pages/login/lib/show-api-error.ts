import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import { ApiError } from '@/api/api-error';

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Email or password is incorrect.',
  LOGIN_TEMPORARILY_LOCKED: 'Too many failed attempts for this email. Wait a minute and try again.',
  RATE_LIMITED: 'Too many attempts from your network. Wait a minute and try again.',
};

export function showApiError<T extends FieldValues>(form: UseFormReturn<T>, error: unknown): void {
  if (!(error instanceof ApiError)) {
    form.setError('root', {
      message: 'Could not reach the server. Check your connection and try again.',
    });
    return;
  }
  if (error.code === 'EMAIL_TAKEN') {
    form.setError(
      'email' as Path<T>,
      { message: 'This email is already registered.' },
      { shouldFocus: true },
    );
    return;
  }
  if (error.code === 'VALIDATION_FAILED' && Array.isArray(error.details)) {
    for (const { field, message } of error.details as { field: string; message: string }[]) {
      form.setError(field as Path<T>, { message });
    }
    return;
  }
  const known = MESSAGES[error.code];
  form.setError('root', {
    message: known ?? `${error.message}${error.requestId ? ` (ref ${error.requestId})` : ''}`,
  });
}
