import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  Res,
  StreamableFile,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import {
  ATTACHMENT_MAX_BYTES,
  DeleteAttachment,
  DownloadAttachment,
  ListAttachments,
  UploadAttachment,
} from '@app/backend-core';
import { ApiErrorDto } from '../../../http/api-error.dto.js';
import type { AuthenticatedRequest } from '../../../http/authenticated-request.js';
import { AttachmentDto, UploadAttachmentDto } from './dto/attachment.dto.js';

type UploadedPart = { originalname: string; buffer: Buffer };

function contentDisposition(fileName: string): string {
  const ascii = fileName.replace(/[^\x20-\x7e]|["\\]/g, '_');
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(fileName)}`;
}

@ApiTags('attachments')
@ApiCookieAuth()
@Controller('projects/:projectId/tasks/:taskId/attachments')
export class AttachmentsController {
  constructor(
    private readonly listAttachments: ListAttachments,
    private readonly uploadAttachment: UploadAttachment,
    private readonly downloadAttachment: DownloadAttachment,
    private readonly deleteAttachment: DeleteAttachment,
  ) {}

  @Get()
  @ApiOkResponse({ type: [AttachmentDto] })
  list(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ): Promise<AttachmentDto[]> {
    return this.listAttachments.execute({ actorId: request.auth.userId, projectId, taskId });
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', { limits: { fileSize: ATTACHMENT_MAX_BYTES, files: 1 } }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadAttachmentDto })
  @ApiCreatedResponse({ type: AttachmentDto })
  @ApiBadRequestResponse({ type: ApiErrorDto, description: 'FILE_TYPE_NOT_ALLOWED' })
  @ApiPayloadTooLargeResponse({ type: ApiErrorDto, description: 'PAYLOAD_TOO_LARGE' })
  upload(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @UploadedFile() file: UploadedPart | undefined,
  ): Promise<AttachmentDto> {
    if (file === undefined) {
      throw new BadRequestException();
    }
    return this.uploadAttachment.execute({
      actorId: request.auth.userId,
      projectId,
      taskId,
      fileName: file.originalname,
      content: file.buffer,
    });
  }

  @Get(':attachmentId/download')
  @ApiProduces('application/pdf', 'image/png', 'image/jpeg')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async download(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ): Promise<StreamableFile> {
    const file = await this.downloadAttachment.execute({
      actorId: request.auth.userId,
      projectId,
      taskId,
      attachmentId,
    });
    response.setHeader('X-Content-Type-Options', 'nosniff');
    return new StreamableFile(file.content, {
      type: file.contentType,
      length: file.sizeBytes,
      disposition: contentDisposition(file.fileName),
    });
  }

  @Delete(':attachmentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse({ description: 'Deleted.' })
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Param('attachmentId', ParseUUIDPipe) attachmentId: string,
  ): Promise<void> {
    return this.deleteAttachment.execute({
      actorId: request.auth.userId,
      projectId,
      taskId,
      attachmentId,
    });
  }
}
