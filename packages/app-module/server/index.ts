import { defineServerModule } from '@product/core';
import { AppServerModule } from './app.module';

export default defineServerModule({
  name: 'app',
  module: AppServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [],
  dependencies: [],
});

export { AppServerModule } from './app.module';
export { AppConfigService } from './app-config.service';
