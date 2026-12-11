export const routes = {
  home: '/',
  login: '/login',
  register: '/register',
  project: (projectId: string) => `/projects/${projectId}`,
  task: (projectId: string, taskId: string) => `/projects/${projectId}/tasks/${taskId}`,
  projectMembers: (projectId: string) => `/projects/${projectId}/members`,
} as const;
