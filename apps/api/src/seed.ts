import {
  Argon2PasswordHasher,
  createDataSource,
  DisplayName,
  Email,
  Project,
  ProjectDescription,
  ProjectName,
  type Role,
  TypeOrmProjectRepository,
  TypeOrmUnitOfWork,
  TypeOrmUserRepository,
  User,
} from '@app/backend-core';
import { randomUUID } from 'node:crypto';
import { loadDatabaseEnv } from './config/env.js';

/** Local demo data only. Every demo account uses this password. */
const DEMO_PASSWORD = 'demo password 1234';
const DEMO_USERS: { email: string; name: string; role: Role }[] = [
  { email: 'owner@example.com', name: 'Olivia Owner', role: 'OWNER' },
  { email: 'admin@example.com', name: 'Adam Admin', role: 'ADMIN' },
  { email: 'member@example.com', name: 'Mia Member', role: 'MEMBER' },
  { email: 'viewer@example.com', name: 'Victor Viewer', role: 'VIEWER' },
];
const DEMO_PROJECTS = [
  { name: 'Website redesign', description: 'New marketing site and blog.' },
  { name: 'Mobile app', description: 'First release of the iOS and Android app.' },
];

const env = loadDatabaseEnv();
const dataSource = createDataSource({
  url: env.DATABASE_URL,
  poolSize: 1,
  applicationName: 'seed',
});
await dataSource.initialize();
try {
  const unitOfWork = new TypeOrmUnitOfWork(dataSource);
  const users = new TypeOrmUserRepository(unitOfWork);
  const projects = new TypeOrmProjectRepository(unitOfWork);
  const hasher = new Argon2PasswordHasher();

  const alreadySeeded = await unitOfWork.run(() =>
    users.findByEmail(Email.from(DEMO_USERS[0]!.email)),
  );
  if (alreadySeeded !== null) {
    console.log(JSON.stringify({ msg: 'seed skipped: demo data already exists' }));
  } else {
    const passwordHash = await hasher.hash(DEMO_PASSWORD);
    await unitOfWork.run(async () => {
      const ids = new Map<string, string>();
      for (const demo of DEMO_USERS) {
        const user = User.register({
          id: randomUUID(),
          email: Email.from(demo.email),
          displayName: DisplayName.from(demo.name),
          passwordHash,
        });
        await users.add(user);
        ids.set(demo.role, user.id);
      }
      const ownerId = ids.get('OWNER')!;
      for (const demo of DEMO_PROJECTS) {
        const now = new Date();
        const project = Project.create({
          id: randomUUID(),
          name: ProjectName.from(demo.name),
          description: ProjectDescription.from(demo.description),
          ownerId,
          now,
        });
        for (const role of ['ADMIN', 'MEMBER', 'VIEWER'] as const) {
          project.addMember(ownerId, ids.get(role)!, role, now);
        }
        await projects.add(project);
      }
    });
    console.log(
      JSON.stringify({
        msg: 'seed finished',
        users: DEMO_USERS.length,
        projects: DEMO_PROJECTS.length,
      }),
    );
  }
} finally {
  await dataSource.destroy();
}
