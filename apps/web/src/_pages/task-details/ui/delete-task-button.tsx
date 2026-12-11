'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { routes } from '@/config/routes';
import { taskKeys } from '@/entities/task/api/task-queries';
import type { Task } from '@/entities/task/model/task';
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

export function DeleteTaskButton({ projectId, task }: { projectId: string; task: Task }) {
  const [pending, setPending] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();

  async function remove() {
    setPending(true);
    try {
      unwrap(
        await apiClient.DELETE('/api/v1/projects/{projectId}/tasks/{taskId}', {
          params: { path: { projectId, taskId: task.id }, query: { version: task.version } },
        }),
      );
      toast.success(`Task “${task.title}” deleted.`);
      router.push(routes.project(projectId));
      queryClient.removeQueries({ queryKey: taskKeys.detail(projectId, task.id) });
      await queryClient.invalidateQueries({ queryKey: taskKeys.all(projectId) });
    } catch (error) {
      await queryClient.invalidateQueries({ queryKey: taskKeys.detail(projectId, task.id) });
      toast.error(
        error instanceof ApiError && error.code === 'VERSION_CONFLICT'
          ? 'Someone changed this task meanwhile. Check the latest version and try again.'
          : 'Could not delete the task. Please try again.',
      );
      setPending(false);
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="outline" className="text-destructive hover:text-destructive">
          <Trash2 aria-hidden />
          Delete
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete “{task.title}”?</AlertDialogTitle>
          <AlertDialogDescription>
            The task disappears from the board and the list. Its history stays in the activity log.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => void remove()}
            disabled={pending}
            className="bg-destructive text-white hover:bg-destructive/90"
          >
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            Delete task
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
