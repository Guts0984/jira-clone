import type { Metadata } from 'next';
import Link from 'next/link';
import { routes } from '@/config/routes';
import { Logo } from '@/ui/logo';
import { LoginForm } from './login-form';

export const metadata: Metadata = { title: 'Log in' };

export function LoginPage() {
  return (
    <div className="space-y-8">
      <Logo className="lg:hidden" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back</h1>
        <p className="text-sm text-muted-foreground">Log in to see your projects and tasks.</p>
      </div>
      <LoginForm />
      <p className="text-center text-sm text-muted-foreground">
        New here?{' '}
        <Link
          href={routes.register}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}
