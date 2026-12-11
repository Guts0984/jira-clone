import { KeyRound } from 'lucide-react';
import { Badge } from '@/ui/badge';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../config/demo-accounts';

export function DemoAccounts({ onPick }: { onPick: (email: string, password: string) => void }) {
  return (
    <section aria-labelledby="demo-accounts" className="rounded-xl border bg-muted/40 p-4">
      <div className="flex items-center gap-2">
        <KeyRound className="size-4 text-primary" aria-hidden />
        <h2 id="demo-accounts" className="text-sm font-medium">
          Demo accounts
        </h2>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Click one to fill the form. Password for all:{' '}
        <code className="font-mono">{DEMO_PASSWORD}</code>
      </p>
      <ul className="mt-3 grid gap-1.5">
        {DEMO_ACCOUNTS.map((account) => (
          <li key={account.email}>
            <button
              type="button"
              onClick={() => onPick(account.email, DEMO_PASSWORD)}
              className="flex w-full items-center justify-between gap-3 rounded-lg border bg-background px-3 py-2 text-left text-sm transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="truncate">{account.email}</span>
              <Badge variant="secondary" className="shrink-0">
                {account.role}
              </Badge>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
