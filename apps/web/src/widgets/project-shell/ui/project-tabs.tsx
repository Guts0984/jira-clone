'use client';

import { useQuery } from '@tanstack/react-query';
import { cn } from 'cn';
import { FileUp, LayoutDashboard, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { routes } from '@/config/routes';
import { projectQueryOptions } from '@/entities/project/api/project-queries';
import { canImport } from '@/entities/project/model/project';

export function ProjectTabs({ projectId }: { projectId: string }) {
  const pathname = usePathname();
  const { data: project } = useQuery(projectQueryOptions(projectId));
  const tabs = [
    { href: routes.project(projectId), label: 'Overview', icon: LayoutDashboard },
    { href: routes.projectMembers(projectId), label: 'Members', icon: Users },
    ...(project && canImport(project)
      ? [{ href: routes.projectImport(projectId), label: 'Import', icon: FileUp }]
      : []),
  ];

  return (
    <nav aria-label="Project sections" className="flex gap-1 border-b">
      {tabs.map(({ href, label, icon: Icon }) => {
        const active =
          pathname === href || (label === 'Overview' && pathname.startsWith(`${href}/tasks/`));
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              '-mb-px flex items-center gap-2 border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
              active && 'border-primary text-foreground',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
