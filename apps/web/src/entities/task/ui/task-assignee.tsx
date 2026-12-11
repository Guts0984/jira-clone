import { UserRound } from 'lucide-react';
import { initials } from '@/helpers/initials';
import { Avatar, AvatarFallback } from '@/ui/avatar';
import type { TaskSummary } from '../model/task';

export function TaskAssignee({
  assignee,
  showName = false,
}: {
  assignee: TaskSummary['assignee'];
  showName?: boolean;
}) {
  if (assignee === null) {
    return (
      <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
        <span className="flex size-6 items-center justify-center rounded-full border border-dashed">
          <UserRound className="size-3.5" aria-hidden />
        </span>
        {showName ? 'Unassigned' : <span className="sr-only">Unassigned</span>}
      </span>
    );
  }
  const label = assignee.isMember
    ? assignee.displayName
    : `${assignee.displayName} (former member)`;
  return (
    <span className="inline-flex min-w-0 items-center gap-2 text-xs" title={label}>
      <Avatar size="sm" className={assignee.isMember ? '' : 'opacity-50'}>
        <AvatarFallback className="bg-primary/10 text-[0.65rem] font-medium text-primary">
          {initials(assignee.displayName)}
        </AvatarFallback>
      </Avatar>
      {showName ? (
        <span className="truncate">{label}</span>
      ) : (
        <span className="sr-only">{label}</span>
      )}
    </span>
  );
}
