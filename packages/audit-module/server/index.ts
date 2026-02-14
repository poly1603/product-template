import { defineServerModule, AUDIT_SERVICE, SYSTEM_LOG_SERVICE } from '@product/core';
import { AuditServerModule } from './audit.module';

export default defineServerModule({
  name: 'audit',
  module: AuditServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [AUDIT_SERVICE, SYSTEM_LOG_SERVICE],
  dependencies: [],
});

export { AuditServerModule } from './audit.module';
export { AuditService } from './audit.service';
export { SystemLogService } from './system-log.service';
