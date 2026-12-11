export const QUEUES = ['project-events', 'imports'] as const;
export type QueueName = (typeof QUEUES)[number];

export const ROUTES: Readonly<Record<string, QueueName>> = {
  MemberRemoved: 'project-events',
  ImportRequested: 'imports',
};
