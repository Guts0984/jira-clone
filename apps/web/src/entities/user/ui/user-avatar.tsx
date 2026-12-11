import { Avatar, AvatarFallback } from '@/ui/avatar';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function UserAvatar({ name }: { name: string }) {
  return (
    <Avatar>
      <AvatarFallback className="bg-primary/10 font-medium text-primary">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
