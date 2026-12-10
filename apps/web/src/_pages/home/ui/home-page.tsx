import { FolderKanban, Plus } from 'lucide-react';
import { Button } from '@/ui/button';
import { Card, CardContent } from '@/ui/card';

export function HomePage() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
          <p className="text-sm text-muted-foreground">Everything your team is working on.</p>
        </div>
        <Button disabled title="Arrives in F4">
          <Plus aria-hidden />
          New project
        </Button>
      </div>
      <Card className="border-dashed shadow-none">
        <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted">
            <FolderKanban className="size-6 text-muted-foreground" aria-hidden />
          </span>
          <h2 className="font-medium">No projects yet</h2>
          <p className="max-w-sm text-sm text-muted-foreground">
            The project list is not built yet. It arrives in F4.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
