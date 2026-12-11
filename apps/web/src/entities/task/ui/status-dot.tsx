import { cn } from 'cn';
import type { TaskStatus } from '../model/task';

const COLORS: Record<TaskStatus, string> = {
  TODO: 'bg-slate-400',
  IN_PROGRESS: 'bg-sky-500',
  IN_REVIEW: 'bg-violet-500',
  DONE: 'bg-emerald-500',
};

export function StatusDot({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-block size-2 shrink-0 rounded-full', COLORS[status], className)}
    />
  );
}
