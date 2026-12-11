'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { projectKeys } from '@/entities/project/api/project-queries';
import type { Project } from '@/entities/project/model/project';
import { showFormError } from '@/helpers/show-form-error';
import { type ProjectValues, projectSchema } from '@/_pages/projects/model/project-schema';
import { Button } from '@/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/ui/dialog';
import { FieldGroup } from '@/ui/field';
import { FormAlert } from '@/ui/form-alert';
import { TextField } from '@/ui/text-field';

export function EditProjectDialog({ project }: { project: Project }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    values: { name: project.name, description: project.description },
  });

  async function onSubmit(values: ProjectValues) {
    try {
      const updated = unwrap(
        await apiClient.PATCH('/api/v1/projects/{projectId}', {
          params: { path: { projectId: project.id } },
          body: { version: project.version, ...values },
        }),
      );
      queryClient.setQueryData(projectKeys.detail(project.id), updated);
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success('Project details saved.');
      setOpen(false);
    } catch (error) {
      if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
        await queryClient.invalidateQueries({ queryKey: projectKeys.detail(project.id) });
      }
      showFormError(form, error, {
        messages: {
          VERSION_CONFLICT:
            'Someone changed this project meanwhile. We loaded the latest version: check it and save again.',
        },
      });
    }
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Pencil aria-hidden />
          Edit
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit project</DialogTitle>
          <DialogDescription>
            Owners and Admins can change the name and description.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <FormAlert message={errors.root?.message} />
            <TextField control={form.control} name="name" label="Name" autoComplete="off" />
            <TextField control={form.control} name="description" label="Description" multiline />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
                Save changes
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
