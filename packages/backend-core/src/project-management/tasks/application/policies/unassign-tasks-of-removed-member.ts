import type { Clock } from '../../../../platform/application/clock.js';
import type { UnitOfWork } from '../../../../platform/application/unit-of-work.js';
import { VersionConflict } from '../../../../platform/domain/version-conflict.js';
import type { ProjectAccess } from '../ports/out/project-access.js';
import type { TaskQueries } from '../ports/out/task-queries.js';
import type { TaskRepository } from '../ports/out/task-repository.js';

export type MemberRemovedNotice = { projectId: string; userId: string };

const MAX_ATTEMPTS = 3;

export class UnassignTasksOfRemovedMember {
  constructor(
    private readonly unitOfWork: UnitOfWork,
    private readonly tasks: TaskRepository,
    private readonly queries: TaskQueries,
    private readonly access: ProjectAccess,
    private readonly clock: Clock,
  ) {}

  async execute({ projectId, userId }: MemberRemovedNotice): Promise<number> {
    const taskIds = await this.unitOfWork.run(() =>
      this.queries.findIdsAssignedTo(projectId, userId),
    );
    let unassigned = 0;
    for (const taskId of taskIds) {
      if (await this.unassignWithRetry(projectId, taskId, userId)) {
        unassigned += 1;
      }
    }
    return unassigned;
  }

  private async unassignWithRetry(
    projectId: string,
    taskId: string,
    userId: string,
  ): Promise<boolean> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await this.unassign(projectId, taskId, userId);
      } catch (error) {
        if (!(error instanceof VersionConflict) || attempt >= MAX_ATTEMPTS) {
          throw error;
        }
      }
    }
  }

  private unassign(projectId: string, taskId: string, userId: string): Promise<boolean> {
    return this.unitOfWork.run(async () => {
      if (await this.access.isMember(projectId, userId)) {
        return false;
      }
      const task = await this.tasks.findById(projectId, taskId);
      if (task === null || task.assigneeId !== userId) {
        return false;
      }
      task.unassign(null, this.clock.now());
      await this.tasks.save(task);
      return true;
    });
  }
}
