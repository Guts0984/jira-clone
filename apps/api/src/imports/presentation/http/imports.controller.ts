import {
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCookieAuth,
  ApiOkResponse,
  ApiPayloadTooLargeResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { GetImportProgress, IMPORT_MAX_BYTES, RequestImport } from '@app/backend-core';
import { ApiErrorDto } from '../../../http/api-error.dto.js';
import type { AuthenticatedRequest } from '../../../http/authenticated-request.js';
import { PageQueryDto } from '../../../http/page.dto.js';
import { ImportAcceptedDto, ImportProgressDto, RequestImportDto } from './dto/import.dto.js';

type UploadedPart = { originalname: string; buffer: Buffer };

@ApiTags('imports')
@ApiCookieAuth()
@Controller('projects/:projectId/imports')
export class ImportsController {
  constructor(
    private readonly requestImport: RequestImport,
    private readonly getImportProgress: GetImportProgress,
  ) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: IMPORT_MAX_BYTES, files: 1 } }))
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: RequestImportDto })
  @ApiAcceptedResponse({ type: ImportAcceptedDto, description: 'Location: the progress URL' })
  @ApiBadRequestResponse({ type: ApiErrorDto, description: 'IMPORT_FILE_INVALID' })
  @ApiPayloadTooLargeResponse({ type: ApiErrorDto, description: 'PAYLOAD_TOO_LARGE' })
  async request(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @UploadedFile() file: UploadedPart | undefined,
  ): Promise<ImportAcceptedDto> {
    if (file === undefined) {
      throw new BadRequestException();
    }
    const accepted = await this.requestImport.execute({
      actorId: request.auth.userId,
      projectId,
      fileName: file.originalname,
      content: file.buffer,
    });
    response.location(`/api/v1/projects/${projectId}/imports/${accepted.importId}`);
    return accepted;
  }

  @Get(':importId')
  @ApiOkResponse({ type: ImportProgressDto })
  progress(
    @Req() request: AuthenticatedRequest,
    @Param('projectId', ParseUUIDPipe) projectId: string,
    @Param('importId', ParseUUIDPipe) importId: string,
    @Query() query: PageQueryDto,
  ): Promise<ImportProgressDto> {
    return this.getImportProgress.execute({
      actorId: request.auth.userId,
      projectId,
      importId,
      page: query.page,
      limit: query.limit,
    });
  }
}
