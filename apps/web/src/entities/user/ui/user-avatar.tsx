import { initials } from '@/helpers/initials';
import { Avatar, AvatarFallback } from '@/ui/avatar';

export function UserAvatar({ name }: { name: string }) {
  return (
    <Avatar>
      <AvatarFallback className="bg-primary/10 font-medium text-primary">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
