import { z } from 'zod';

export const addMemberSchema = z.object({
  email: z.email('Enter a valid email address.').max(254),
  role: z.enum(['ADMIN', 'MEMBER', 'VIEWER']),
});

export type AddMemberValues = z.infer<typeof addMemberSchema>;
