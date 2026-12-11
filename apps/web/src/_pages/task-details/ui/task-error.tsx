import { CircleAlert, SearchX } from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/api/api-error';
import { routes } from '@/config/routes';
import { Button } from '@/ui/button';
import { Card, CardContent } from '@/ui/card';

export function TaskError({ projectId, error }: { projectId: string; error: Error }) {
  const notFound = error instanceof ApiError && error.status === 404;
  return (
    <Card className="shadow-none">
      <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted">
          {notFound ? (
            <SearchX className="size-6 text-muted-foreground" aria-hidden />
          ) : (
            <CircleAlert className="size-6 text-destructive" aria-hidden />
          )}
        </span>
        <h1 className="font-medium">{notFound ? 'Task not found' : 'Could not load this task'}</h1>
        <p className="max-w-sm text-sm text-muted-foreground">
          {notFound
            ? 'It may have been deleted.'
            : `Please try again.${error instanceof ApiError && error.requestId ? ` Ref ${error.requestId}` : ''}`}
        </p>
        <Button asChild variant="outline">
          <Link href={routes.project(projectId)}>Back to tasks</Link>
        </Button>
      </CardContent>
    </Card>
  );
}
