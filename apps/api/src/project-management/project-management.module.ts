import { Module } from '@nestjs/common';
import {
  AddMember,
  ChangeTaskStatus,
  CreateTask,
  DeleteTask,
  EditTask,
  GetTask,
  ListTasks,
  type TaskDeps,
  TypeOrmProjectAccess,
  TypeOrmTaskQueries,
  TypeOrmTaskRepository,
  ChangeMemberRole,
  CLOCK,
  type Clock,
  CreateProject,
  GetProject,
  IdentityMemberCandidates,
  ListMembers,
  ListMyProjects,
  MEMBER_CANDIDATES,
  type MemberCandidates,
  PROJECT_QUERIES,
  PROJECT_REPOSITORY,
  type ProjectQueries,
  type ProjectRepository,
  RemoveMember,
  SystemClock,
  TypeOrmProjectQueries,
  TypeOrmProjectRepository,
  TypeOrmUnitOfWork,
  TypeOrmUserRepository,
  UNIT_OF_WORK,
  UpdateProject,
  UserDirectory,
} from '@app/backend-core';
import { MembersController } from './presentation/http/members.controller.js';
import { ProjectsController } from './presentation/http/projects.controller.js';
import { TasksController } from './presentation/http/tasks.controller.js';

const TASK_DEPS = Symbol('TASK_DEPS');
const TASK_USE_CASES = [ListTasks, GetTask, CreateTask, EditTask, ChangeTaskStatus, DeleteTask];

@Module({
  controllers: [ProjectsController, MembersController, TasksController],
  providers: [
    { provide: CLOCK, useClass: SystemClock },
    {
      provide: PROJECT_REPOSITORY,
      inject: [UNIT_OF_WORK],
      useFactory: (unitOfWork: TypeOrmUnitOfWork) => new TypeOrmProjectRepository(unitOfWork),
    },
    {
      provide: PROJECT_QUERIES,
      inject: [UNIT_OF_WORK],
      useFactory: (unitOfWork: TypeOrmUnitOfWork) => new TypeOrmProjectQueries(unitOfWork),
    },
    {
      provide: MEMBER_CANDIDATES,
      inject: [UNIT_OF_WORK],
      useFactory: (unitOfWork: TypeOrmUnitOfWork) =>
        new IdentityMemberCandidates(new UserDirectory(new TypeOrmUserRepository(unitOfWork))),
    },
    {
      provide: CreateProject,
      inject: [UNIT_OF_WORK, PROJECT_REPOSITORY, PROJECT_QUERIES, CLOCK],
      useFactory: (u: TypeOrmUnitOfWork, r: ProjectRepository, q: ProjectQueries, c: Clock) =>
        new CreateProject(u, r, q, c),
    },
    {
      provide: ListMyProjects,
      inject: [UNIT_OF_WORK, PROJECT_QUERIES],
      useFactory: (u: TypeOrmUnitOfWork, q: ProjectQueries) => new ListMyProjects(u, q),
    },
    {
      provide: GetProject,
      inject: [UNIT_OF_WORK, PROJECT_QUERIES],
      useFactory: (u: TypeOrmUnitOfWork, q: ProjectQueries) => new GetProject(u, q),
    },
    {
      provide: UpdateProject,
      inject: [UNIT_OF_WORK, PROJECT_REPOSITORY, PROJECT_QUERIES, CLOCK],
      useFactory: (u: TypeOrmUnitOfWork, r: ProjectRepository, q: ProjectQueries, c: Clock) =>
        new UpdateProject(u, r, q, c),
    },
    {
      provide: ListMembers,
      inject: [UNIT_OF_WORK, PROJECT_QUERIES],
      useFactory: (u: TypeOrmUnitOfWork, q: ProjectQueries) => new ListMembers(u, q),
    },
    {
      provide: AddMember,
      inject: [UNIT_OF_WORK, PROJECT_REPOSITORY, MEMBER_CANDIDATES, PROJECT_QUERIES, CLOCK],
      useFactory: (
        u: TypeOrmUnitOfWork,
        r: ProjectRepository,
        m: MemberCandidates,
        q: ProjectQueries,
        c: Clock,
      ) => new AddMember(u, r, m, q, c),
    },
    {
      provide: ChangeMemberRole,
      inject: [UNIT_OF_WORK, PROJECT_REPOSITORY, PROJECT_QUERIES, CLOCK],
      useFactory: (u: TypeOrmUnitOfWork, r: ProjectRepository, q: ProjectQueries, c: Clock) =>
        new ChangeMemberRole(u, r, q, c),
    },
    {
      provide: RemoveMember,
      inject: [UNIT_OF_WORK, PROJECT_REPOSITORY, CLOCK],
      useFactory: (u: TypeOrmUnitOfWork, r: ProjectRepository, c: Clock) =>
        new RemoveMember(u, r, c),
    },
    {
      provide: TASK_DEPS,
      inject: [UNIT_OF_WORK, CLOCK],
      useFactory: (unitOfWork: TypeOrmUnitOfWork, clock: Clock): TaskDeps => ({
        unitOfWork,
        tasks: new TypeOrmTaskRepository(unitOfWork),
        queries: new TypeOrmTaskQueries(unitOfWork),
        access: new TypeOrmProjectAccess(unitOfWork),
        clock,
      }),
    },
    ...TASK_USE_CASES.map((UseCase) => ({
      provide: UseCase,
      inject: [TASK_DEPS],
      useFactory: (deps: TaskDeps) => new UseCase(deps),
    })),
  ],
})
export class ProjectManagementModule {}
