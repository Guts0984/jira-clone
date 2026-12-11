'use client';

import { useId } from 'react';
import { type Control, Controller, type FieldValues, type Path } from 'react-hook-form';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/ui/field';
import { Input } from '@/ui/input';
import { Textarea } from '@/ui/textarea';

type TextFieldProps<T extends FieldValues> = {
  control: Control<T>;
  name: Path<T>;
  label: string;
  type?: 'text' | 'email' | 'password' | 'date';
  autoComplete?: string;
  description?: string;
  multiline?: boolean;
};

export function TextField<T extends FieldValues>({
  control,
  name,
  label,
  type = 'text',
  autoComplete,
  description,
  multiline = false,
}: TextFieldProps<T>) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <FieldLabel htmlFor={id}>{label}</FieldLabel>
          {multiline ? (
            <Textarea
              {...field}
              id={id}
              rows={4}
              aria-invalid={fieldState.invalid}
              aria-describedby={
                fieldState.invalid ? `${id}-error` : description ? `${id}-description` : undefined
              }
            />
          ) : (
            <Input
              {...field}
              id={id}
              type={type}
              autoComplete={autoComplete}
              aria-invalid={fieldState.invalid}
              aria-describedby={
                fieldState.invalid ? `${id}-error` : description ? `${id}-description` : undefined
              }
            />
          )}
          {fieldState.invalid ? (
            <FieldError id={`${id}-error`} errors={[fieldState.error]} />
          ) : (
            description && (
              <FieldDescription id={`${id}-description`}>{description}</FieldDescription>
            )
          )}
        </Field>
      )}
    />
  );
}
