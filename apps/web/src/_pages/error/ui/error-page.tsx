'use client';

import { Button } from '@/ui/button';

export function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-2 p-4 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="text-sm text-muted-foreground">Please try again.</p>
      <Button onClick={reset} className="mt-4">
        Try again
      </Button>
    </main>
  );
}
