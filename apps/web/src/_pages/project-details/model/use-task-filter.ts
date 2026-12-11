'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import {
  parseTaskFilter,
  type TaskFilter,
  toSearchParams,
} from '@/entities/task/model/task-filter';

const fromLocation = () => {
  const params = new URLSearchParams(window.location.search);
  return parseTaskFilter((key) => params.get(key));
};

export function useTaskFilter() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const filter = parseTaskFilter((key) => searchParams.get(key));

  const update = (change: Partial<TaskFilter>) => {
    const query = toSearchParams({ ...fromLocation(), page: 1, ...change }).toString();
    window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
  };

  return { filter, update };
}
