import { defineServerModule } from '@product/core';
import { CmsServerModule } from './cms.module';

export default defineServerModule({
  name: 'cms',
  module: CmsServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [],
  dependencies: [],
});

export { CmsServerModule } from './cms.module';
export { CmsService } from './cms.service';
