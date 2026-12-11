'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { TextField } from '@/ui/text-field';

export function PasswordField<T extends FieldValues>({
  control,
  name = 'password' as Path<T>,
  autoComplete,
  description,
}: {
  control: Control<T>;
  name?: Path<T>;
  autoComplete: 'current-password' | 'new-password';
  description?: string;
}) {
  return (
    <TextField
      control={control}
      name={name}
      label="Password"
      type="password"
      autoComplete={autoComplete}
      {...(description === undefined ? {} : { description })}
    />
  );
}
