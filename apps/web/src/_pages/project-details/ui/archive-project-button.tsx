'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Archive, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { projectKeys } from '@/entities/project/api/project-queries';
import type { Project } from '@/entities/project/model/project';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/ui/alert-dialog';
import { Button } from '@/ui/button';

export function ArchiveProjectButton({ project }: { project: Project }) {
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();

  async function archive() {
    setPending(true);
    try {
      const archived = unwrap(
        await apiClient.PATCH('/api/v1/projects/{projectId}', {
          params: { path: { projectId: project.id } },
          body: { version: project.version, archived: true },
        }),
      );
      queryClient.setQueryData(projectKeys.detail(project.id), archived);
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success('Project archived. It is now read-only.');
    } catch (error) {
      await queryClient.invalidateQueries({ queryKey: projectKeys.detail(project.id) });
      toast.error(
        error instanceof ApiError && error.code === 'VERSION_CONFLICT'
          ? 'Someone changed this project meanwhile. Check the latest version and try again.'
          : 'Could not archive the project. Please try again.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="text-destructive hover:text-destructive">
          <Archive aria-hidden />
          Archive
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Archive “{project.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Everyone can still read it, but nobody can change it any more. Archiving can&apos;t be
            undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void archive()}
            disabled={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            Archive project
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
