import { defineServerModule, VISITOR_SERVICE } from '@product/core';
import { VisitorServerModule } from './visitor.module';

export default defineServerModule({
  name: 'visitor',
  module: VisitorServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [VISITOR_SERVICE],
  dependencies: [],
});

export { VisitorServerModule } from './visitor.module';
export { VisitorService } from './services/visitor.service';
