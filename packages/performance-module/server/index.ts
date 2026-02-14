import { defineServerModule, PERFORMANCE_SERVICE } from '@product/core';
import { PerformanceServerModule } from './performance.module';

export default defineServerModule({
  name: 'performance',
  module: PerformanceServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [PERFORMANCE_SERVICE],
  dependencies: [],
});

export { PerformanceServerModule } from './performance.module';
export { PerformanceService } from './services/performance.service';
