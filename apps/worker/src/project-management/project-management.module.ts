import { type BeforeApplicationShutdown, Inject, Logger, Module } from '@nestjs/common';
import {
  BullMqConsumer,
  ProcessMessage,
  SystemClock,
  TypeOrmOutboxStore,
  TypeOrmProjectAccess,
  TypeOrmTaskQueries,
  TypeOrmTaskRepository,
  type TypeOrmUnitOfWork,
  UnassignTasksOfRemovedMember,
  UNIT_OF_WORK,
} from '@app/backend-core';
import type { Redis } from 'ioredis';
import { REDIS } from '../constants.js';

@Module({
  providers: [
    {
      provide: BullMqConsumer,
      inject: [UNIT_OF_WORK, REDIS],
      useFactory: (unitOfWork: TypeOrmUnitOfWork, connection: Redis) => {
        const logger = new Logger('ProjectEvents');
        const policy = new UnassignTasksOfRemovedMember(
          unitOfWork,
          new TypeOrmTaskRepository(unitOfWork),
          new TypeOrmTaskQueries(unitOfWork),
          new TypeOrmProjectAccess(unitOfWork),
          new SystemClock(),
        );
        const processMessage = new ProcessMessage(unitOfWork, new TypeOrmOutboxStore(unitOfWork), {
          MemberRemoved: async (payload) => {
            const projectId = String(payload.projectId);
            const userId = String(payload.userId);
            const unassigned = await policy.execute({ projectId, userId });
            logger.log({ projectId, userId, unassigned }, 'member removed: tasks unassigned');
          },
        });
        const consumer = new BullMqConsumer('project-events', connection, (message) =>
          processMessage.execute(message),
        );
        consumer.onFailed((type, error) =>
          logger.warn({ type, err: error }, 'project event failed, will retry'),
        );
        return consumer;
      },
    },
  ],
})
export class ProjectManagementModule implements BeforeApplicationShutdown {
  private readonly logger = new Logger('Shutdown');

  constructor(@Inject(BullMqConsumer) private readonly consumer: BullMqConsumer) {}

  async beforeApplicationShutdown(): Promise<void> {
    await this.consumer.close();
    this.logger.log('project events consumer stopped');
  }
}
