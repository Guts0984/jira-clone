'use client';

import { type ReactNode, useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import { AppForm, type AppFormProps } from '@/ui/app-form';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';

type FormDialogProps<T extends FieldValues> = Omit<AppFormProps<T>, 'onCancel' | 'footer'> & {
  trigger: ReactNode;
  title: string;
  description: string;
  className?: string;
};

export function FormDialog<T extends FieldValues>({
  trigger,
  title,
  description,
  className = 'sm:max-w-lg',
  onSuccess,
  ...formProps
}: FormDialogProps<T>) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className={className}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <AppForm
          {...formProps}
          onCancel={() => setOpen(false)}
          onSuccess={() => {
            setOpen(false);
            onSuccess?.();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
