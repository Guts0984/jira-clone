import type { Metadata } from 'next';
import { TaskDetails } from './task-details';

export const metadata: Metadata = { title: 'Task' };

export async function TaskDetailsPage({
  params,
}: PageProps<'/projects/[projectId]/tasks/[taskId]'>) {
  const { projectId, taskId } = await params;
  return <TaskDetails projectId={projectId} taskId={taskId} />;
}
