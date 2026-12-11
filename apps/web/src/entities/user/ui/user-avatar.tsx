import { Avatar, AvatarFallback } from '@/ui/avatar';
import type { CurrentUser } from '../model/current-user';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UserAvatar({ user }: { user: CurrentUser }) {
  return (
    <Avatar>
      <AvatarFallback className="bg-primary/10 font-medium text-primary">
        {initials(user.displayName)}
      </AvatarFallback>
    </Avatar>
  );
}
