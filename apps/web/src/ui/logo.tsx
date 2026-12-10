import { SquareKanban } from 'lucide-react';
import { cn } from 'cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight', className)}>
      <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <SquareKanban className="size-4" aria-hidden />
      </span>
      Taskboard
    </span>
  );
}
