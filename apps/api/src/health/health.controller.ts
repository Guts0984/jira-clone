import { Controller, Get, HttpStatus, Inject, Res } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiProperty,
  ApiServiceUnavailableResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import type { DataSource } from 'typeorm';
import { DATA_SOURCE } from '../constants.js';
import { Public } from '../identity/presentation/http/auth.guard.js';

export class HealthStatusDto {
  @ApiProperty({ enum: ['ok', 'unavailable'] })
  status!: 'ok' | 'unavailable';
}

@ApiTags('health')
@Public()
@Controller('health')
export class HealthController {
  constructor(@Inject(DATA_SOURCE) private readonly dataSource: DataSource) {}

  @Get('live')
  @ApiOkResponse({ type: HealthStatusDto, description: 'The process is running.' })
  live(): HealthStatusDto {
    return { status: 'ok' };
  }

  @Get('ready')
  @ApiOkResponse({ type: HealthStatusDto, description: 'The API can reach the database.' })
  @ApiServiceUnavailableResponse({
    type: HealthStatusDto,
    description: 'The database is unreachable.',
  })
  async ready(@Res({ passthrough: true }) response: Response): Promise<HealthStatusDto> {
    try {
      await this.dataSource.query('SELECT 1');
      return { status: 'ok' };
    } catch {
      response.status(HttpStatus.SERVICE_UNAVAILABLE);
      return { status: 'unavailable' };
    }
  }
}
