export type ProjectsView = 'active' | 'archived' | 'all';

export function viewHref(view: ProjectsView, page = 1): string {
  const params = new URLSearchParams();
  if (view !== 'active') {
    params.set('view', view);
  }
  if (page > 1) {
    params.set('page', String(page));
  }
  const query = params.toString();
  return query === '' ? '/' : `/?${query}`;
}
