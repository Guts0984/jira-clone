'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, CircleAlert, FolderKanban } from 'lucide-react';
import Link from 'next/link';
import { ApiError } from '@/api/api-error';
import {
  PROJECTS_PAGE_SIZE,
  type ProjectListFilter,
  projectListQueryOptions,
} from '@/entities/project/api/project-queries';
import { ProjectCard } from '@/entities/project/ui/project-card';
import { Button } from '@/ui/button';
import { Card, CardContent } from '@/ui/card';
import { Skeleton } from '@/ui/skeleton';
import { type ProjectsView, viewHref } from '../helpers/view-href';
import { CreateProjectDialog } from './create-project-dialog';

export function ProjectsList({ view, page }: { view: ProjectsView; page: number }) {
  const filter: ProjectListFilter = {
    page,
    ...(view === 'all' ? {} : { archived: view === 'archived' }),
  };
  const hrefFor = (target: number) => viewHref(view, target);
  const { data, error, isPending } = useQuery(projectListQueryOptions(filter));

  if (isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-44 rounded-xl" />
        ))}
      </div>
    );
  }
  if (error) {
    return (
      <Card className="border-destructive/30 shadow-none">
        <CardContent className="flex items-center gap-3 py-6 text-sm">
          <CircleAlert className="size-5 text-destructive" aria-hidden />
          <span>
            Could not load your projects.
            {error instanceof ApiError && error.requestId && (
              <span className="text-muted-foreground"> Ref {error.requestId}</span>
            )}
          </span>
        </CardContent>
      </Card>
    );
  }
  if (data.items.length === 0) {
    return (
      <Card className="border-dashed shadow-none">
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10">
            <FolderKanban className="size-6 text-primary" aria-hidden />
          </span>
          <h2 className="font-medium">
            {filter.archived === true ? 'No archived projects' : 'No projects here yet'}
          </h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            Create a project, or ask an Owner or Admin to add you to theirs.
          </p>
          {filter.archived !== true && <CreateProjectDialog />}
        </CardContent>
      </Card>
    );
  }

  const pages = Math.max(1, Math.ceil(data.total / PROJECTS_PAGE_SIZE));
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {data.items.map((project) => (
          <ProjectCard key={project.id} project={project} />
        ))}
      </div>
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {filter.page} of {pages} · {data.total} projects
          </p>
          <div className="flex gap-2">
            <Button asChild variant="outline" size="sm" aria-disabled={filter.page <= 1}>
              <Link
                href={hrefFor(Math.max(1, filter.page - 1))}
                className={filter.page <= 1 ? 'pointer-events-none opacity-50' : ''}
              >
                <ChevronLeft aria-hidden />
                Previous
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" aria-disabled={filter.page >= pages}>
              <Link
                href={hrefFor(Math.min(pages, filter.page + 1))}
                className={filter.page >= pages ? 'pointer-events-none opacity-50' : ''}
              >
                Next
                <ChevronRight aria-hidden />
              </Link>
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
