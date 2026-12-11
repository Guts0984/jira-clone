import type { Metadata } from 'next';
import Link from 'next/link';
import { routes } from '@/config/routes';
import { Logo } from '@/ui/logo';
import { RegisterForm } from './register-form';

export const metadata: Metadata = { title: 'Create account' };

export function RegisterPage() {
  return (
    <div className="space-y-8">
      <Logo className="lg:hidden" />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-sm text-muted-foreground">Start planning with your team in a minute.</p>
      </div>
      <RegisterForm />
      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link
          href={routes.login}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Log in
        </Link>
      </p>
    </div>
  );
}
