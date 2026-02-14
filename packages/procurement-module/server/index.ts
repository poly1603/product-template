import { defineServerModule, PROCUREMENT_SERVICE } from '@product/core';
import { ProcurementServerModule } from './procurement.module';

export default defineServerModule({
  name: 'procurement',
  module: ProcurementServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [PROCUREMENT_SERVICE],
  dependencies: [],
});

export { ProcurementServerModule } from './procurement.module';
export { ProcurementService } from './services/procurement.service';
