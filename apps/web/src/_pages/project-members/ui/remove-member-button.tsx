'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Loader2, UserMinus } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { memberKeys } from '@/entities/member/api/member-queries';
import type { Member } from '@/entities/member/model/member';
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

export function RemoveMemberButton({ projectId, member }: { projectId: string; member: Member }) {
  const [pending, setPending] = useState(false);
  const queryClient = useQueryClient();

  async function remove() {
    setPending(true);
    try {
      unwrap(
        await apiClient.DELETE('/api/v1/projects/{projectId}/members/{userId}', {
          params: { path: { projectId, userId: member.userId } },
        }),
      );
      toast.success(`${member.displayName} was removed from the project.`);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : 'Could not remove the member. Please try again.',
      );
    } finally {
      setPending(false);
      await queryClient.invalidateQueries({ queryKey: memberKeys.list(projectId) });
    }
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Remove ${member.displayName}`}>
          <UserMinus aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Remove {member.displayName}?</AlertDialogTitle>
          <AlertDialogDescription>
            They lose access to this project right away. Tasks assigned to them are unassigned
            shortly after, not in the same moment.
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
            Remove member
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
