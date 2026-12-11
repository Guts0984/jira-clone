/** Created by the seed script (apps/api/src/seed.ts) for local demos. */
export const DEMO_PASSWORD = 'demo password 1234';

export const DEMO_ACCOUNTS = [
  { role: 'Owner', email: 'owner@example.com' },
  { role: 'Admin', email: 'admin@example.com' },
  { role: 'Member', email: 'member@example.com' },
  { role: 'Viewer', email: 'viewer@example.com' },
] as const;
