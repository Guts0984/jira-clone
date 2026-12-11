import { z } from 'zod';

const email = z.email('Enter a valid email address.').max(254);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password.'),
});

export const registerSchema = z.object({
  displayName: z.string().trim().min(1, 'Enter your name.').max(100, 'Use at most 100 characters.'),
  email,
  password: z
    .string()
    .min(15, 'Use at least 15 characters.')
    .max(128, 'Use at most 128 characters.'),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
