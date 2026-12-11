import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import {
  ChangeTaskStatus,
  CreateTask,
  DeleteTask,
  EditTask,
  GetTask,
  ListTasks,
  type TaskSortField,
} from '@app/backend-core';
import { ApiErrorDto } from '../../../http/api-error.dto.js';
import type { AuthenticatedRequest } from '../../../http/authenticated-request.js';
import {
  ChangeTaskStatusDto,
  CreateTaskDto,
  DeleteTaskQueryDto,
  EditTaskDto,
  ListTasksQueryDto,
  TaskDto,
  TaskPageDto,
} from './dto/task.dto.js';

const CONFLICT_EXAMPLES = {
  TASK_INVALID_TRANSITION: {
    summary: 'Status change not allowed',
    value: {
      code: 'TASK_INVALID_TRANSITION',
      message: 'A task cannot move from TODO to DONE.',
      requestId: 'b1f0c2d4',
    },
  },
  VERSION_CONFLICT: {
    summary: 'Someone else saved first',
    value: {
      code: 'VERSION_CONFLICT',
      message: 'This was changed by someone else. Reload and try again.',
      requestId: 'b1f0c2d4',
    },
  },
};

@ApiTags('tasks')
@ApiCookieAuth()
@Controller('projects/:projectId/tasks')
export class TasksController {
  constructor(
    private readonly listTasks: ListTasks,
    private readonly getTask: GetTask,
    private readonly createTask: CreateTask,
    private readonly editTask: EditTask,
    private readonly changeTaskStatus: ChangeTaskStatus,
    private readonly deleteTask: DeleteTask,
  ) {}

  @Get()
  @ApiOkResponse({ type: TaskPageDto })
  list(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: ListTasksQueryDto,
  ): Promise<TaskPageDto> {
    const descending = query.sort.startsWith('-');
    return this.listTasks.execute({
      actorId: request.auth.userId,
      projectId,
      page: query.page,
      limit: query.limit,
      ...(query.status === undefined ? {} : { statuses: query.status }),
      ...(query.priority === undefined ? {} : { priorities: query.priority }),
      ...(query.assigneeId === undefined ? {} : { assigneeId: query.assigneeId.toLowerCase() }),
      ...(query.q === undefined ? {} : { q: query.q }),
      sort: {
        field: (descending ? query.sort.slice(1) : query.sort) as TaskSortField,
        descending,
      },
    });
  }

  @Post()
  @ApiCreatedResponse({ type: TaskDto })
  @ApiConflictResponse({ type: ApiErrorDto, description: 'ASSIGNEE_NOT_MEMBER, PROJECT_ARCHIVED' })
  create(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: CreateTaskDto,
  ): Promise<TaskDto> {
    return this.createTask.execute({ actorId: request.auth.userId, projectId, ...body });
  }

  @Get(':taskId')
  @ApiOkResponse({ type: TaskDto })
  get(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ): Promise<TaskDto> {
    return this.getTask.execute({ actorId: request.auth.userId, projectId, taskId });
  }

  @Patch(':taskId')
  @ApiOkResponse({ type: TaskDto })
  @ApiConflictResponse({
    type: ApiErrorDto,
    description: 'ASSIGNEE_NOT_MEMBER, VERSION_CONFLICT, PROJECT_ARCHIVED',
    examples: { VERSION_CONFLICT: CONFLICT_EXAMPLES.VERSION_CONFLICT },
  })
  edit(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() body: EditTaskDto,
  ): Promise<TaskDto> {
    return this.editTask.execute({ actorId: request.auth.userId, projectId, taskId, ...body });
  }

  @Patch(':taskId/status')
  @ApiOkResponse({ type: TaskDto })
  @ApiConflictResponse({
    type: ApiErrorDto,
    description: 'TASK_INVALID_TRANSITION, VERSION_CONFLICT, PROJECT_ARCHIVED',
    examples: CONFLICT_EXAMPLES,
  })
  changeStatus(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() body: ChangeTaskStatusDto,
  ): Promise<TaskDto> {
    return this.changeTaskStatus.execute({
      actorId: request.auth.userId,
      projectId,
      taskId,
      status: body.status,
      version: body.version,
    });
  }

  @Delete(':taskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Deleted; hidden from now on.' })
  @ApiConflictResponse({ type: ApiErrorDto, description: 'VERSION_CONFLICT, PROJECT_ARCHIVED' })
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Query() query: DeleteTaskQueryDto,
  ): Promise<void> {
    return this.deleteTask.execute({
      actorId: request.auth.userId,
      projectId,
      taskId,
      version: query.version,
    });
  }
}
