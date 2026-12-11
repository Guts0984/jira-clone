export const routes = {
  home: '/',
  login: '/login',
  register: '/register',
  project: (projectId: string) => `/projects/${projectId}`,
} as const;
