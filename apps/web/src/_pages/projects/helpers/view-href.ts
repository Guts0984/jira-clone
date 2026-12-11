export type ProjectsView = 'active' | 'archived' | 'all';

/** The list's state lives in the URL (survives reload, AC07): `/?view=archived&page=2`. */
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
