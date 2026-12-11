'use client';

import { useMutation } from '@tanstack/react-query';
import { Download, FileSpreadsheet, Upload } from 'lucide-react';
import { useId, useState } from 'react';
import { toast } from 'sonner';
import { ApiError } from '@/api/api-error';
import { requestImport } from '@/entities/import/api/import-api';
import { Button } from '@/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/card';

export function ImportTasksForm({
  projectId,
  onRequested,
}: {
  projectId: string;
  onRequested: (importId: string) => void;
}) {
  const inputId = useId();
  const [file, setFile] = useState<File | null>(null);
  const mutation = useMutation({
    mutationFn: (chosen: File) => requestImport(projectId, chosen),
    onSuccess: ({ importId }) => {
      setFile(null);
      onRequested(importId);
    },
    onError: (error) => {
      const reason =
        error instanceof ApiError && error.status === 413
          ? 'The file is larger than 10 MiB.'
          : error.message;
      toast.error('Could not start the import', { description: reason });
    },
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Import tasks from CSV</CardTitle>
        <CardDescription>
          UTF-8 file with the header <code className="font-mono">title,description,priority</code>,
          up to 10 000 rows and 10 MiB. Every valid row becomes a To Do task.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-3 sm:flex-row sm:items-center"
          onSubmit={(event) => {
            event.preventDefault();
            if (file) {
              mutation.mutate(file);
            }
          }}
        >
          <label
            htmlFor={inputId}
            className="flex flex-1 cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-3 text-sm transition-colors hover:bg-muted/50 focus-within:ring-[3px] focus-within:ring-ring/50"
          >
            <FileSpreadsheet className="size-5 text-muted-foreground" aria-hidden />
            <span className={file ? 'font-medium' : 'text-muted-foreground'}>
              {file ? file.name : 'Choose a .csv file'}
            </span>
            <input
              id={inputId}
              type="file"
              accept=".csv,text/csv"
              aria-label="CSV file"
              className="sr-only"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
            />
          </label>
          <Button type="submit" disabled={!file || mutation.isPending}>
            <Upload aria-hidden />
            {mutation.isPending ? 'Uploading…' : 'Start import'}
          </Button>
        </form>
        <a
          href="/sample-tasks.csv"
          download
          className="mt-3 inline-flex items-center gap-1.5 text-sm text-primary underline-offset-4 hover:underline"
        >
          <Download className="size-4" aria-hidden />
          Download a sample CSV
        </a>
      </CardContent>
    </Card>
  );
}
