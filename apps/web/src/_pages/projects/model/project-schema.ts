import { z } from 'zod';

export const projectSchema = z.object({
  name: z.string().trim().min(1, 'Enter a project name.').max(100, 'Use at most 100 characters.'),
  description: z.string().max(5000, 'Use at most 5000 characters.'),
});

export type ProjectValues = z.infer<typeof projectSchema>;
