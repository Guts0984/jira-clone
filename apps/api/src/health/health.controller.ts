import { Controller, Get } from '@nestjs/common';

// Liveness only: says the process answers HTTP. Readiness (database, Redis) comes in B1.
@Controller('health')
export class HealthController {
  @Get()
  check(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
