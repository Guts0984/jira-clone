import Link from 'next/link';
import { routes } from '@/config/routes';
import { Button } from '@/ui/button';

export function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-4 text-center">
      <p className="text-6xl font-semibold tracking-tight text-muted-foreground/50">404</p>
      <h1 className="text-xl font-semibold">Page not found</h1>
      <p className="text-sm text-muted-foreground">The page you are looking for does not exist.</p>
      <Button asChild className="mt-4">
        <Link href={routes.home}>Go to projects</Link>
      </Button>
    </main>
  );
}
