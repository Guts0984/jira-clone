import type { ReactNode } from 'react';
import { Logo } from '@/ui/logo';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary p-10 text-primary-foreground lg:flex">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,oklch(1_0_0/0.12),transparent_50%),radial-gradient(circle_at_80%_80%,oklch(1_0_0/0.08),transparent_45%)]"
        />
        <Logo className="relative [&>span]:bg-primary-foreground [&>span]:text-primary" />
        <div className="relative space-y-3">
          <p className="text-3xl font-semibold leading-tight tracking-tight">
            Plan the work. Move the cards. Ship together.
          </p>
          <p className="text-primary-foreground/70">
            Projects, tasks and a shared board for small teams.
          </p>
        </div>
      </aside>
      <main className="flex items-center justify-center bg-background p-6">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
