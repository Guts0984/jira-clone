import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { PageQueryDto } from './page.dto.js';

const STATUSES = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;
const SORTS = ['createdAt', 'updatedAt', 'dueDate', 'priority', 'title'] as const;
const SORT_VALUES = SORTS.flatMap((field) => [field, `-${field}`]);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const ASSIGNEE_FILTER = /^(none|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

type Status = (typeof STATUSES)[number];
type Priority = (typeof PRIORITIES)[number];

const commaList = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.split(',').filter(Boolean) : value;

export class CreateTaskDto {
  @ApiProperty({ minLength: 1, maxLength: 150, example: 'Design the login page' })
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title!: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: PRIORITIES, default: 'MEDIUM' })
  @IsOptional()
  @IsIn(PRIORITIES)
  priority?: Priority;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID()
  assigneeId?: string;

  @ApiPropertyOptional({ example: '2026-12-31', description: 'YYYY-MM-DD' })
  @IsOptional()
  @Matches(DATE)
  dueDate?: string;
}

export class EditTaskDto {
  @ApiProperty({ minimum: 1, description: 'The version you are looking at.' })
  @IsInt()
  @Min(1)
  version!: number;

  @ApiPropertyOptional({ minLength: 1, maxLength: 150 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(150)
  title?: string;

  @ApiPropertyOptional({ maxLength: 5000 })
  @IsOptional()
  @IsString()
  @MaxLength(5000)
  description?: string;

  @ApiPropertyOptional({ enum: PRIORITIES })
  @IsOptional()
  @IsIn(PRIORITIES)
  priority?: Priority;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'null = unassign',
  })
  @ValidateIf((dto: EditTaskDto) => dto.assigneeId !== undefined && dto.assigneeId !== null)
  @IsUUID()
  assigneeId?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true, example: '2026-12-31' })
  @ValidateIf((dto: EditTaskDto) => dto.dueDate !== undefined && dto.dueDate !== null)
  @Matches(DATE)
  dueDate?: string | null;
}

export class ChangeTaskStatusDto {
  @ApiProperty({ enum: STATUSES })
  @IsIn(STATUSES)
  status!: Status;

  @ApiProperty({ minimum: 1 })
  @IsInt()
  @Min(1)
  version!: number;
}

export class DeleteTaskQueryDto {
  @ApiProperty({ minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  version!: number;
}

export class ListTasksQueryDto extends PageQueryDto {
  @ApiPropertyOptional({ description: 'Comma-separated, e.g. TODO,IN_PROGRESS' })
  @IsOptional()
  @Transform(commaList)
  @IsIn(STATUSES, { each: true })
  status?: Status[];

  @ApiPropertyOptional({ description: 'Comma-separated, e.g. HIGH,URGENT' })
  @IsOptional()
  @Transform(commaList)
  @IsIn(PRIORITIES, { each: true })
  priority?: Priority[];

  @ApiPropertyOptional({ description: 'A user id, or none for unassigned tasks' })
  @IsOptional()
  @Matches(ASSIGNEE_FILTER)
  assigneeId?: string;

  @ApiPropertyOptional({ minLength: 1, maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ enum: SORT_VALUES, default: '-createdAt' })
  @IsOptional()
  @IsIn(SORT_VALUES)
  sort: string = '-createdAt';
}

export class TaskAssigneeDto {
  @ApiProperty({ format: 'uuid' }) userId!: string;
  @ApiProperty() displayName!: string;
  @ApiProperty({ description: 'false = former member, unassigned soon' }) isMember!: boolean;
}

export class TaskSummaryDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() title!: string;
  @ApiProperty({ enum: STATUSES }) status!: Status;
  @ApiProperty({ enum: PRIORITIES }) priority!: Priority;
  @ApiProperty({ type: TaskAssigneeDto, nullable: true }) assignee!: TaskAssigneeDto | null;
  @ApiProperty({ type: String, nullable: true, example: '2026-12-31' }) dueDate!: string | null;
  @ApiProperty() version!: number;
  @ApiProperty({ type: String, format: 'date-time' }) createdAt!: Date;
  @ApiProperty({ type: String, format: 'date-time' }) updatedAt!: Date;
}

export class TaskDto extends TaskSummaryDto {
  @ApiProperty() description!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) importId!: string | null;
}

export class TaskPageDto {
  @ApiProperty({ type: [TaskSummaryDto] }) items!: TaskSummaryDto[];
  @ApiProperty() total!: number;
  @ApiProperty() page!: number;
  @ApiProperty() limit!: number;
}
