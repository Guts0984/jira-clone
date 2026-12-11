export const routes = {
  home: '/',
  login: '/login',
  register: '/register',
  project: (projectId: string) => `/projects/${projectId}`,
  projectMembers: (projectId: string) => `/projects/${projectId}/members`,
} as const;
