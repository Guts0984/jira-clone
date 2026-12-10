import type { components } from './generated/api.js';

export type { components, operations, paths } from './generated/api.js';

export type ApiError = components['schemas']['ApiErrorDto'];
export type FieldError = components['schemas']['FieldErrorDto'];
