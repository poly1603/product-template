import { defineServerModule, REPORT_SERVICE } from '@product/core';
import { ReportServerModule } from './report.module';

export default defineServerModule({
  name: 'report',
  module: ReportServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [REPORT_SERVICE],
  dependencies: [],
});

export { ReportServerModule } from './report.module';
export { ReportService } from './services/report.service';
