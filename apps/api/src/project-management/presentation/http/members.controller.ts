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
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { AddMember, ChangeMemberRole, ListMembers, RemoveMember } from '@app/backend-core';
import type { AuthenticatedRequest } from '../../../http/authenticated-request.js';
import { AddMemberDto, ChangeMemberRoleDto, MemberDto, MemberPageDto } from './dto/member.dto.js';
import { PageQueryDto } from '../../../http/page.dto.js';

@ApiTags('members')
@ApiCookieAuth()
@Controller('projects/:projectId/members')
export class MembersController {
  constructor(
    private readonly listMembers: ListMembers,
    private readonly addMember: AddMember,
    private readonly changeMemberRole: ChangeMemberRole,
    private readonly removeMember: RemoveMember,
  ) {}

  @Get()
  @ApiOkResponse({ type: MemberPageDto })
  list(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Query() query: PageQueryDto,
  ): Promise<MemberPageDto> {
    return this.listMembers.execute({
      actorId: request.auth.userId,
      projectId,
      page: query.page,
      limit: query.limit,
    });
  }

  @Post()
  @ApiCreatedResponse({ type: MemberDto })
  add(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Body() body: AddMemberDto,
  ): Promise<MemberDto> {
    return this.addMember.execute({ actorId: request.auth.userId, projectId, ...body });
  }

  @Patch(':userId')
  @ApiOkResponse({ type: MemberDto })
  changeRole(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
    @Body() body: ChangeMemberRoleDto,
  ): Promise<MemberDto> {
    return this.changeMemberRole.execute({
      actorId: request.auth.userId,
      projectId,
      userId,
      role: body.role,
    });
  }

  @Delete(':userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Removed; their tasks are unassigned soon after (#8).' })
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('userId', ParseUUIDPipe) userId: string,
  ): Promise<void> {
    return this.removeMember.execute({ actorId: request.auth.userId, projectId, userId });
  }
}
