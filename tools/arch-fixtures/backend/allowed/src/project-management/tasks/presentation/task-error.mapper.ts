import { TaskNotFoundError } from '../domain/errors.js';

export const isNotFound = (error: unknown): boolean => error instanceof TaskNotFoundError;
