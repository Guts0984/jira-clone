import Link from 'next/link';
import { routes } from '@/config/routes';
import { Logo } from '@/ui/logo';
import { UserMenu } from './user-menu';

export function AppHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href={routes.home} aria-label="Taskboard home">
          <Logo />
        </Link>
        <UserMenu />
      </div>
    </header>
  );
}
