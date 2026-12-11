'use client';

import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { canImport } from '@/entities/project/model/project';
import { ProjectError } from '@/entities/project/ui/project-error';
import { ImportTasksForm } from '@/features/import-tasks/ui/import-tasks-form';
import { Card, CardContent } from '@/ui/card';
import { Skeleton } from '@/ui/skeleton';
import { ImportProgressCard } from './import-progress-card';

export function ProjectImport({ projectId }: { projectId: string }) {
  const project = useQuery(projectQueryOptions(projectId));
  const router = useRouter();
  const pathname = usePathname();
  const importId = useSearchParams().get('importId');

  if (project.error) {
    return <ProjectError error={project.error} />;
  }
  if (project.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  const allowed = canImport(project.data);
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Import</h1>
        <p className="text-sm text-muted-foreground">
          Create many tasks in {project.data.name} from one CSV file.
        </p>
      </div>
      {allowed ? (
        <ImportTasksForm
          projectId={projectId}
          onRequested={(id) => router.replace(`${pathname}?importId=${id}`)}
        />
      ) : (
        <Card className="shadow-none">
          <CardContent className="flex items-center gap-3 text-sm text-muted-foreground">
            <Lock className="size-4" aria-hidden />
            Only an Owner or Admin of an active project can import tasks.
          </CardContent>
        </Card>
      )}
      {importId && <ImportProgressCard key={importId} projectId={projectId} importId={importId} />}
    </div>
  );
}
