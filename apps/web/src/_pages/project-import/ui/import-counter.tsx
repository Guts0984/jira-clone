import { cn } from 'cn';

const TONES = {
  plain: 'text-foreground',
  success: 'text-emerald-600 dark:text-emerald-400',
  danger: 'text-destructive',
};

export function ImportCounter({
  label,
  value,
  tone = 'plain',
}: {
  label: string;
  value: number;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="rounded-lg border bg-muted/30 px-4 py-3">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn('text-2xl font-semibold tabular-nums', TONES[tone])}
        data-testid={`import-${label.toLowerCase()}`}
      >
        {value.toLocaleString('en-US')}
      </dd>
    </div>
  );
}
