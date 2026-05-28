import { Controller, Get, Header, Res } from '@nestjs/common';
import { Response } from 'express';
import { Public } from '../../modules/auth/decorators/public.decorator';
import { MetricsService } from '../../monitoring/metrics/metrics.service';

@Controller()
export class HealthController {
  constructor(private readonly metrics: MetricsService) {}

  @Public()
  @Get('health')
  health() {
    return { status: 'ok', service: 'stayid-backend' };
  }

  @Public()
  @Get('metrics')
  @Header('Content-Type', 'text/plain; charset=utf-8')
  async metricsEndpoint(@Res() res: Response) {
    res.setHeader('Content-Type', this.metrics.registry.contentType);
    res.send(await this.metrics.registry.metrics());
  }
}
