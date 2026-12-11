import { cn } from 'cn';
import { CircleCheck, CircleX, Loader2, TriangleAlert } from 'lucide-react';
import { Badge } from '@/ui/badge';
import { IMPORT_STATUS_LABELS, type ImportStatus } from '../model/import';

const STYLES: Record<ImportStatus, { className: string; icon: typeof CircleCheck }> = {
  PENDING: { className: 'bg-muted text-muted-foreground', icon: Loader2 },
  PROCESSING: { className: 'bg-primary/10 text-primary', icon: Loader2 },
  COMPLETED: {
    className: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
    icon: CircleCheck,
  },
  COMPLETED_WITH_ERRORS: {
    className: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
    icon: TriangleAlert,
  },
  FAILED: { className: 'bg-destructive/10 text-destructive', icon: CircleX },
};

export function ImportStatusBadge({ status }: { status: ImportStatus }) {
  const { className, icon: Icon } = STYLES[status];
  const spinning = status === 'PENDING' || status === 'PROCESSING';
  return (
    <Badge className={cn('gap-1.5', className)}>
      <Icon className={cn(spinning && 'animate-spin')} aria-hidden />
      {IMPORT_STATUS_LABELS[status]}
    </Badge>
  );
}
