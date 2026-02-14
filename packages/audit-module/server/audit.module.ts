import { Module, Global } from '@nestjs/common';
import { AUDIT_SERVICE, SYSTEM_LOG_SERVICE } from '@product/core';
import { AuditService } from './audit.service';
import { AdminAuditController } from './audit.controller';
import { SystemLogService } from './system-log.service';
import { AdminSystemLogController } from './system-log.controller';

@Global()
@Module({
  controllers: [AdminAuditController, AdminSystemLogController],
  providers: [
    AuditService,
    { provide: AUDIT_SERVICE, useExisting: AuditService },
    SystemLogService,
    { provide: SYSTEM_LOG_SERVICE, useExisting: SystemLogService },
  ],
  exports: [AuditService, AUDIT_SERVICE, SystemLogService, SYSTEM_LOG_SERVICE],
})
export class AuditServerModule {}
