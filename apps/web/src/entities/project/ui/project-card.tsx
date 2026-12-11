import { Archive, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/config/routes';
import { Badge } from '@/ui/badge';
import { Card, CardContent } from '@/ui/card';
import type { Project } from '../model/project';
import { RoleBadge } from './role-badge';

const updated = new Intl.DateTimeFormat('en', { dateStyle: 'medium' });

export function ProjectCard({ project }: { project: Project }) {
  return (
    <Link
      href={routes.project(project.id)}
      className="group block rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
    >
      <Card className="h-full gap-0 py-0 transition-all group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:shadow-md">
        <CardContent className="flex h-full flex-col gap-4 p-5">
          <div className="flex items-start justify-between gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <FolderKanban className="size-5" aria-hidden />
            </span>
            <div className="flex flex-wrap justify-end gap-1.5">
              {project.archived && (
                <Badge variant="outline" className="gap-1 text-muted-foreground">
                  <Archive aria-hidden />
                  Archived
                </Badge>
              )}
              <RoleBadge role={project.myRole} />
            </div>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h3 className="truncate font-semibold tracking-tight">{project.name}</h3>
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {project.description || 'No description yet.'}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Updated {updated.format(new Date(project.updatedAt))}
          </p>
        </CardContent>
      </Card>
    </Link>
  );
}
