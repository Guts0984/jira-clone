import { cn } from 'cn';
import { ChevronsUp, ChevronUp, Equal, ChevronDown } from 'lucide-react';
import { Badge } from '@/ui/badge';
import { type Priority, PRIORITY_LABELS } from '../model/task';

const STYLES: Record<Priority, { className: string; icon: typeof ChevronUp }> = {
  LOW: { className: 'bg-slate-500/10 text-slate-600', icon: ChevronDown },
  MEDIUM: { className: 'bg-sky-500/10 text-sky-700', icon: Equal },
  HIGH: { className: 'bg-amber-500/15 text-amber-700', icon: ChevronUp },
  URGENT: { className: 'bg-red-500/10 text-red-700', icon: ChevronsUp },
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  const { className, icon: Icon } = STYLES[priority];
  return (
    <Badge variant="outline" className={cn('gap-1 border-transparent', className)}>
      <Icon aria-hidden />
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}
