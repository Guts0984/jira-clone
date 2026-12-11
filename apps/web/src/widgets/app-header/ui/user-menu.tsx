'use client';

import { useQuery } from '@tanstack/react-query';
import { ChevronDown, LogOut } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { getQueryClient } from '@/api/query-client';
import { routes } from '@/config/routes';
import { logOut } from '@/entities/user/api/auth-api';
import { meQueryOptions } from '@/entities/user/api/me-query';
import { UserAvatar } from '@/entities/user/ui/user-avatar';
import { Button } from '@/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/ui/dropdown-menu';
import { Skeleton } from '@/ui/skeleton';

export function UserMenu() {
  const { data: user } = useQuery(meQueryOptions());
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogOut() {
    setLoggingOut(true);
    try {
      await logOut();
      getQueryClient().clear();
      window.location.assign(routes.login);
    } catch {
      setLoggingOut(false);
      toast.error('Could not log out. Please try again.');
    }
  }

  if (!user) {
    return <Skeleton className="h-9 w-32 rounded-full" />;
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-auto gap-2 rounded-full py-1 pr-3 pl-1">
          <UserAvatar name={user.displayName} />
          <span className="hidden max-w-40 truncate text-sm font-medium sm:inline">
            {user.displayName}
          </span>
          <ChevronDown className="text-muted-foreground" aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{user.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={loggingOut} onSelect={() => void handleLogOut()}>
          <LogOut aria-hidden />
          Log out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
