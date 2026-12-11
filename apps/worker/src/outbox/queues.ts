export const QUEUES = ['project-events', 'imports'] as const;
export type QueueName = (typeof QUEUES)[number];

/** Which queue each public event goes to. */
export const ROUTES: Readonly<Record<string, QueueName>> = {
  MemberRemoved: 'project-events',
  ImportRequested: 'imports',
};
