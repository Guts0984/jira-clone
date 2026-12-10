import type { Metadata } from 'next';
import { Logo } from '@/ui/logo';

export const metadata: Metadata = { title: 'Log in' };

export function LoginPage() {
  return (
    <div className="space-y-6">
      <Logo className="lg:hidden" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Log in to your account.</p>
      </div>
      <p className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
        Not built yet: the login form arrives in F3.
      </p>
    </div>
  );
}
