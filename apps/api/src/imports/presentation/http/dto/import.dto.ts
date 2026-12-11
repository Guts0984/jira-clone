import { ApiProperty } from '@nestjs/swagger';
import { IMPORT_STATUSES, type ImportStatus } from '@app/backend-core';

export class RequestImportDto {
  @ApiProperty({
    type: 'string',
    format: 'binary',
    description:
      'UTF-8 CSV with the header title,description,priority; up to 10 MiB and 10 000 rows',
  })
  file!: unknown;
}

export class ImportAcceptedDto {
  @ApiProperty({ format: 'uuid' }) importId!: string;
  @ApiProperty({ enum: IMPORT_STATUSES }) status!: ImportStatus;
}

export class ImportReportRowDto {
  @ApiProperty() rowNumber!: number;
  @ApiProperty() reason!: string;
}

export class ImportReportPageDto {
  @ApiProperty({ type: [ImportReportRowDto] }) items!: ImportReportRowDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}

export class ImportProgressDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ enum: IMPORT_STATUSES }) status!: ImportStatus;
  @ApiProperty() fileName!: string;
  @ApiProperty() total!: number;
  @ApiProperty() processed!: number;
  @ApiProperty() succeeded!: number;
  @ApiProperty() failed!: number;
  @ApiProperty({ type: String, nullable: true }) failureReason!: string | null;
  @ApiProperty({ type: ImportReportPageDto }) report!: ImportReportPageDto;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) startedAt!: Date | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true }) finishedAt!: Date | null;
}
