import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
} from '@nestjs/common';
import { ApiCookieAuth, ApiCreatedResponse, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CreateProject, GetProject, ListMyProjects, UpdateProject } from '@app/backend-core';
import type { AuthenticatedRequest } from '../../../http/authenticated-request.js';
import {
  CreateProjectDto,
  ListProjectsQueryDto,
  ProjectDto,
  ProjectPageDto,
  UpdateProjectDto,
} from './dto/project.dto.js';

@ApiTags('projects')
@ApiCookieAuth()
@Controller('projects')
export class ProjectsController {
  constructor(
    private readonly createProject: CreateProject,
    private readonly listMyProjects: ListMyProjects,
    private readonly getProject: GetProject,
    private readonly updateProject: UpdateProject,
  ) {}

  @Get()
  @ApiOkResponse({ type: ProjectPageDto })
  list(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListProjectsQueryDto,
  ): Promise<ProjectPageDto> {
    return this.listMyProjects.execute({
      actorId: request.auth.userId,
      page: query.page,
      limit: query.limit,
      ...(query.archived === undefined ? {} : { archived: query.archived }),
    });
  }

  @Post()
  @ApiCreatedResponse({ type: ProjectDto })
  create(
    @Req() request: AuthenticatedRequest,
    @Body() body: CreateProjectDto,
  ): Promise<ProjectDto> {
    return this.createProject.execute({ actorId: request.auth.userId, ...body });
  }

  @Get(':projectId')
  @ApiOkResponse({ type: ProjectDto })
  get(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
  ): Promise<ProjectDto> {
    return this.getProject.execute({ actorId: request.auth.userId, projectId });
  }

  @Patch(':projectId')
  @ApiOkResponse({ type: ProjectDto })
  update(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: UpdateProjectDto,
  ): Promise<ProjectDto> {
    const { archived, ...details } = body;
    return this.updateProject.execute({
      actorId: request.auth.userId,
      projectId,
      ...details,
      ...(archived === undefined ? {} : { archive: archived }),
    });
  }
}
