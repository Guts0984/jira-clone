import { randomUUID } from 'node:crypto';

export const newTaskId = (): string => randomUUID();
