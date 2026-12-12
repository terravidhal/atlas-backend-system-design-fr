import { Controller, Get, Header } from '@nestjs/common';
import { MetricsRegistry } from './metrics.js';

// Prometheus scrapes this route. It returns the text exposition format, not
// JSON: `/metrics` is a machine endpoint, not a public API.
@Controller()
export class MetricsController {
  constructor(private readonly metrics: MetricsRegistry) {}

  @Get('metrics')
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  render(): string {
    return this.metrics.render();
  }
}
