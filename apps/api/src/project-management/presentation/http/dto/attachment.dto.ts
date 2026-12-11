import { ApiProperty } from '@nestjs/swagger';
import {
  ATTACHMENT_MAX_BYTES,
  ATTACHMENT_TYPES,
  type AttachmentContentType,
  FILE_NAME_MAX_LENGTH,
} from '@app/backend-core';

export class AttachmentUploaderDto {
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() displayName!: string;
}

export class AttachmentDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) taskId!: string;
  @ApiProperty({ maxLength: FILE_NAME_MAX_LENGTH }) fileName!: string;
  @ApiProperty({ enum: Object.keys(ATTACHMENT_TYPES) }) contentType!: AttachmentContentType;
  @ApiProperty({ minimum: 1, maximum: ATTACHMENT_MAX_BYTES }) sizeBytes!: number;
  @ApiProperty({ type: AttachmentUploaderDto }) uploader!: AttachmentUploaderDto;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
}

export class UploadAttachmentDto {
  @ApiProperty({ type: 'string', format: 'binary', description: 'PDF, PNG or JPEG, up to 10 MiB' })
  file!: unknown;
}
