'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError, unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { projectKeys } from '@/entities/project/api/project-queries';
import type { Project } from '@/entities/project/model/project';
import { type ProjectValues, projectSchema } from '@/_pages/projects/model/project-schema';
import { Button } from '@/ui/button';
import { FormDialog } from '@/ui/form-dialog';
import { TextField } from '@/ui/text-field';

export function EditProjectDialog({ project }: { project: Project }) {
  const queryClient = useQueryClient();

  async function save(values: ProjectValues) {
    const updated = unwrap(
      await apiClient.PATCH('/api/v1/projects/{projectId}', {
        params: { path: { projectId: project.id } },
        body: { version: project.version, ...values },
      }),
    );
    queryClient.setQueryData(projectKeys.detail(project.id), updated);
    await queryClient.invalidateQueries({ queryKey: projectKeys.all });
    toast.success('Project details saved.');
  }

  async function reloadOnConflict(error: unknown) {
    if (error instanceof ApiError && error.code === 'VERSION_CONFLICT') {
      await queryClient.invalidateQueries({ queryKey: projectKeys.detail(project.id) });
    }
  }

  return (
    <FormDialog
      trigger={
        <Button variant="outline">
          <Pencil aria-hidden />
          Edit
        </Button>
      }
      title="Edit project"
      description="Owners and Admins can change the name and description."
      schema={projectSchema}
      defaultValues={{ name: '', description: '' }}
      values={{ name: project.name, description: project.description }}
      onSubmit={save}
      onError={reloadOnConflict}
      errors={{
        messages: {
          VERSION_CONFLICT:
            'Someone changed this project meanwhile. We loaded the latest version: check it and save again.',
        },
      }}
      submitLabel="Save changes"
    >
      {(form) => (
        <>
          <TextField control={form.control} name="name" label="Name" autoComplete="off" />
          <TextField control={form.control} name="description" label="Description" multiline />
        </>
      )}
    </FormDialog>
  );
}
