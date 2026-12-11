'use client';

import type { Control, FieldValues, Path } from 'react-hook-form';
import { TextField } from '@/ui/text-field';

export function EmailField<T extends FieldValues>({
  control,
  name = 'email' as Path<T>,
  autoComplete = 'email',
}: {
  control: Control<T>;
  name?: Path<T>;
  autoComplete?: string;
}) {
  return (
    <TextField
      control={control}
      name={name}
      label="Email"
      type="email"
      autoComplete={autoComplete}
    />
  );
}
