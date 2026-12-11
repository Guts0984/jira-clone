import { cn } from 'cn';
import { Badge } from '@/ui/badge';
import type { ProjectRole } from '../model/project';

const LABELS: Record<ProjectRole, string> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: 'Member',
  VIEWER: 'Viewer',
};

const STYLES: Record<ProjectRole, string> = {
  OWNER: 'border-transparent bg-primary/10 text-primary',
  ADMIN: 'border-transparent bg-sky-500/10 text-sky-700',
  MEMBER: 'border-transparent bg-emerald-500/10 text-emerald-700',
  VIEWER: 'border-transparent bg-muted text-muted-foreground',
};

export function RoleBadge({ role, className }: { role: ProjectRole; className?: string }) {
  return (
    <Badge variant="outline" className={cn(STYLES[role], className)}>
      {LABELS[role]}
    </Badge>
  );
}
