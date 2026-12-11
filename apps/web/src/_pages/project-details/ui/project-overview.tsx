import { Archive, Eye } from 'lucide-react';
import {
  canArchive,
  canChangeDetails,
  canWorkOnTasks,
  type Project,
} from '@/entities/project/model/project';
import { RoleBadge } from '@/entities/project/ui/role-badge';
import { Alert, AlertDescription, AlertTitle } from '@/ui/alert';
import { ArchiveProjectButton } from './archive-project-button';
import { EditProjectDialog } from './edit-project-dialog';
import { TasksSection } from './tasks-section';

export function ProjectOverview({ project }: { project: Project }) {
  const readOnly = !canChangeDetails(project);
  return (
    <div className="space-y-6">
      {project.archived && (
        <Alert>
          <Archive aria-hidden />
          <AlertTitle>This project is archived</AlertTitle>
          <AlertDescription>
            Everything stays readable, but nothing can be changed.
          </AlertDescription>
        </Alert>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="truncate text-2xl font-semibold tracking-tight">{project.name}</h1>
            <RoleBadge role={project.myRole} />
          </div>
          <p className="max-w-2xl text-sm whitespace-pre-line text-muted-foreground">
            {project.description || 'No description yet.'}
          </p>
        </div>
        <div className="flex gap-2">
          {canChangeDetails(project) && <EditProjectDialog project={project} />}
          {canArchive(project) && <ArchiveProjectButton project={project} />}
        </div>
      </div>
      {readOnly && !project.archived && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Eye className="size-4" aria-hidden />
          You can view this project. Only Owners and Admins change its details.
        </p>
      )}
      <TasksSection projectId={project.id} canEdit={canWorkOnTasks(project)} />
    </div>
  );
}
