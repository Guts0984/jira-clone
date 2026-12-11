'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRight, CircleX } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { routes } from '@/config/routes';
import { importQueryOptions } from '@/entities/import/api/import-queries';
import { isFinished } from '@/entities/import/model/import';
import { ImportStatusBadge } from '@/entities/import/ui/import-status-badge';
import { taskKeys } from '@/entities/task/api/task-queries';
import { Alert, AlertDescription, AlertTitle } from '@/ui/alert';
import { Button } from '@/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/ui/card';
import { Progress } from '@/ui/progress';
import { Skeleton } from '@/ui/skeleton';
import { ImportCounter } from './import-counter';
import { ImportReport } from './import-report';

export function ImportProgressCard({
  projectId,
  importId,
}: {
  projectId: string;
  importId: string;
}) {
  const [page, setPage] = useState(1);
  const queryClient = useQueryClient();
  const { data, error, isPending } = useQuery(importQueryOptions(projectId, importId, page));
  const finished = isFinished(data?.status);

  useEffect(() => {
    if (finished) {
      void queryClient.invalidateQueries({ queryKey: taskKeys.all(projectId) });
    }
  }, [finished, projectId, queryClient]);

  if (isPending) {
    return <Skeleton className="h-64 rounded-xl" />;
  }
  if (error) {
    return (
      <Alert variant="destructive">
        <CircleX aria-hidden />
        <AlertTitle>Could not load this import</AlertTitle>
        <AlertDescription>{error.message}</AlertDescription>
      </Alert>
    );
  }

  const percent = data.total === 0 ? 0 : Math.round((data.processed / data.total) * 100);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="truncate">{data.fileName}</CardTitle>
        <CardDescription>
          {finished ? 'Finished' : 'Checking for progress every few seconds…'}
        </CardDescription>
        <CardAction>
          <ImportStatusBadge status={data.status} />
        </CardAction>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Progress value={percent} aria-label="Import progress" />
          <p className="text-right text-xs text-muted-foreground tabular-nums">
            {data.processed.toLocaleString('en-US')} of {data.total.toLocaleString('en-US')} rows ·{' '}
            {percent}%
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <ImportCounter label="Total" value={data.total} />
          <ImportCounter label="Processed" value={data.processed} />
          <ImportCounter label="Succeeded" value={data.succeeded} tone="success" />
          <ImportCounter label="Failed" value={data.failed} tone="danger" />
        </dl>
        {data.failureReason && (
          <Alert variant="destructive">
            <CircleX aria-hidden />
            <AlertTitle>The import stopped</AlertTitle>
            <AlertDescription>{data.failureReason}</AlertDescription>
          </Alert>
        )}
        {data.report.total > 0 && <ImportReport report={data.report} onPage={setPage} />}
        {finished && data.succeeded > 0 && (
          <Button asChild variant="outline">
            <Link href={routes.project(projectId)}>
              View tasks
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
