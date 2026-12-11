'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { routes } from '@/config/routes';
import { projectListQueryOptions } from '@/entities/project/api/project-queries';
import { Skeleton } from '@/ui/skeleton';

export function ProjectSidebar({ currentId }: { currentId: string }) {
  const { data } = useQuery(projectListQueryOptions({ page: 1 }));

  return (
    <aside className="hidden w-60 shrink-0 lg:block">
      <div className="sticky top-24 space-y-4">
        <Link
          href={routes.home}
          className="flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          All projects
        </Link>
        <nav aria-label="Your projects" className="space-y-1">
          <p className="px-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Your projects
          </p>
          {data === undefined
            ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="mx-3 h-7" />)
            : data.items.map((project) => (
                <Link
                  key={project.id}
                  href={routes.project(project.id)}
                  aria-current={project.id === currentId ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-2 truncate rounded-md px-3 py-1.5 text-sm transition-colors hover:bg-muted',
                    project.id === currentId &&
                      'bg-primary/10 font-medium text-primary hover:bg-primary/10',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'size-2 shrink-0 rounded-full bg-muted-foreground/30',
                      project.id === currentId && 'bg-primary',
                    )}
                  />
                  <span className="truncate">{project.name}</span>
                </Link>
              ))}
        </nav>
      </div>
    </aside>
  );
}
