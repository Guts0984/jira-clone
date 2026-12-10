import { z } from 'zod';

export const TaskTitle = z.string().min(1);
