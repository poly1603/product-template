import { defineServerModule, CONFIG_SERVICE } from '@product/core';
import { ConfigServerModule } from './config.module';

export default defineServerModule({
  name: 'config',
  module: ConfigServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [CONFIG_SERVICE],
  dependencies: [],
});

export { ConfigServerModule } from './config.module';
export { ConfigService } from './config.service';
