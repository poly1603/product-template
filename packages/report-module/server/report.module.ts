import { Module } from '@nestjs/common';
import { REPORT_SERVICE } from '@product/core';
import { ReportService } from './services/report.service';
import { ReportController } from './controllers/report.controller';

@Module({
  controllers: [ReportController],
  providers: [ReportService, { provide: REPORT_SERVICE, useExisting: ReportService }],
  exports: [ReportService, REPORT_SERVICE],
})
export class ReportServerModule {}
