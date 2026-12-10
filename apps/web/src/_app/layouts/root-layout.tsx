import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from './providers';
import '../styles/globals.css';

export const metadata: Metadata = {
  title: { default: 'Taskboard', template: '%s · Taskboard' },
  description: 'Projects, tasks and a shared board for small teams.',
};

export function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable}>
      <body className="min-h-dvh bg-muted/40 antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
