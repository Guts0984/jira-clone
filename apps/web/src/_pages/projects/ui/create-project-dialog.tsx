'use client';

import { useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { routes } from '@/config/routes';
import { projectKeys } from '@/entities/project/api/project-queries';
import { Button } from '@/ui/button';
import { FormDialog } from '@/ui/form-dialog';
import { TextField } from '@/ui/text-field';
import { type ProjectValues, projectSchema } from '../model/project-schema';

export function CreateProjectDialog() {
  const router = useRouter();
  const queryClient = useQueryClient();

  async function create(values: ProjectValues) {
    const project = unwrap(await apiClient.POST('/api/v1/projects', { body: values }));
    queryClient.setQueryData(projectKeys.detail(project.id), project);
    await queryClient.invalidateQueries({ queryKey: projectKeys.all });
    toast.success(`Project “${project.name}” created.`);
    router.push(routes.project(project.id));
  }

  return (
    <FormDialog
      trigger={
        <Button>
          <Plus aria-hidden />
          New project
        </Button>
      }
      title="New project"
      description="You become its Owner. Add your team afterwards."
      schema={projectSchema}
      defaultValues={{ name: '', description: '' }}
      onSubmit={create}
      submitLabel="Create project"
    >
      {(form) => (
        <>
          <TextField control={form.control} name="name" label="Name" autoComplete="off" />
          <TextField
            control={form.control}
            name="description"
            label="Description"
            description="Optional. What is this project about?"
            multiline
          />
        </>
      )}
    </FormDialog>
  );
}
