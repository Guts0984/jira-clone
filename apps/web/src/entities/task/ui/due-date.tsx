import { cn } from 'cn';
import { CalendarDays } from 'lucide-react';
import type { TaskStatus } from '../model/task';

const format = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });

export function DueDate({ dueDate, status }: { dueDate: string | null; status: TaskStatus }) {
  if (dueDate === null) {
    return null;
  }
  const overdue = status !== 'DONE' && dueDate < new Date().toISOString().slice(0, 10);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 text-xs',
        overdue ? 'font-medium text-red-600' : 'text-muted-foreground',
      )}
    >
      <CalendarDays className="size-3.5" aria-hidden />
      {overdue && <span className="sr-only">Overdue, </span>}
      {format.format(new Date(`${dueDate}T00:00:00Z`))}
    </span>
  );
}
