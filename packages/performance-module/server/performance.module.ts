import { Module } from '@nestjs/common';
import { PERFORMANCE_SERVICE } from '@product/core';
import { PerformanceController } from './controllers/performance.controller';
import { PerformanceService } from './services/performance.service';

@Module({
  controllers: [PerformanceController],
  providers: [PerformanceService, { provide: PERFORMANCE_SERVICE, useExisting: PerformanceService }],
  exports: [PerformanceService, PERFORMANCE_SERVICE],
})
export class PerformanceServerModule {}
