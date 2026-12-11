import type { Metadata } from 'next';
import Link from 'next/link';
import { cn } from 'cn';
import { CreateProjectDialog } from './create-project-dialog';
import { type ProjectsView, viewHref } from '../helpers/view-href';
import { ProjectsList } from './projects-list';

export const metadata: Metadata = { title: 'Projects' };

const VIEWS: { view: ProjectsView; label: string }[] = [
  { view: 'active', label: 'Active' },
  { view: 'archived', label: 'Archived' },
  { view: 'all', label: 'All' },
];

export async function ProjectsPage({ searchParams }: PageProps<'/'>) {
  const params = await searchParams;
  const view: ProjectsView =
    params.view === 'archived' || params.view === 'all' ? params.view : 'active';
  const page = Math.max(1, Number.parseInt(String(params.page ?? '1'), 10) || 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">Everything your team is working on.</p>
        </div>
        <CreateProjectDialog />
      </div>
      <nav aria-label="Filter projects" className="inline-flex rounded-lg bg-muted p-1">
        {VIEWS.map((item) => (
          <Link
            key={item.view}
            href={viewHref(item.view)}
            aria-current={item.view === view ? 'page' : undefined}
            className={cn(
              'rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground',
              item.view === view && 'bg-background text-foreground shadow-sm',
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <ProjectsList view={view} page={page} />
    </div>
  );
}
