'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { Loader2, Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { unwrap } from '@/api/api-error';
import { apiClient } from '@/api/browser-client';
import { routes } from '@/config/routes';
import { projectKeys } from '@/entities/project/api/project-queries';
import { showFormError } from '@/helpers/show-form-error';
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
import { type ProjectValues, projectSchema } from '../model/project-schema';

export function CreateProjectDialog() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const form = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema),
    defaultValues: { name: '', description: '' },
  });

  async function onSubmit(values: ProjectValues) {
    try {
      const project = unwrap(await apiClient.POST('/api/v1/projects', { body: values }));
      queryClient.setQueryData(projectKeys.detail(project.id), project);
      await queryClient.invalidateQueries({ queryKey: projectKeys.all });
      toast.success(`Project “${project.name}” created.`);
      setOpen(false);
      form.reset();
      router.push(routes.project(project.id));
    } catch (error) {
      showFormError(form, error);
    }
  }

  const { isSubmitting, errors } = form.formState;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus aria-hidden />
          New project
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>New project</DialogTitle>
          <DialogDescription>You become its Owner. Add your team afterwards.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(event) => void form.handleSubmit(onSubmit)(event)} noValidate>
          <FieldGroup>
            <FormAlert message={errors.root?.message} />
            <TextField control={form.control} name="name" label="Name" autoComplete="off" />
            <TextField
              control={form.control}
              name="description"
              label="Description"
              description="Optional. What is this project about?"
              multiline
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
                Create project
              </Button>
            </DialogFooter>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
