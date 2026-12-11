export const API_PATHS = {
  login: '/api/v1/auth/login',
  register: '/api/v1/auth/register',
  refresh: '/api/v1/auth/refresh',
  logout: '/api/v1/auth/logout',
  me: '/api/v1/auth/me',
  projects: '/api/v1/projects',
  project: '/api/v1/projects/{projectId}',
  members: '/api/v1/projects/{projectId}/members',
  member: '/api/v1/projects/{projectId}/members/{userId}',
  tasks: '/api/v1/projects/{projectId}/tasks',
  task: '/api/v1/projects/{projectId}/tasks/{taskId}',
  taskStatus: '/api/v1/projects/{projectId}/tasks/{taskId}/status',
} as const;
