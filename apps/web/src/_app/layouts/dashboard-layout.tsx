import Link from 'next/link';
import type { ReactNode } from 'react';
import { routes } from '@/config/routes';
import { Button } from '@/ui/button';
import { Logo } from '@/ui/logo';

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href={routes.home} aria-label="Taskboard home">
            <Logo />
          </Link>
          <Button asChild variant="outline" size="sm">
            <Link href={routes.login}>Log in</Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
