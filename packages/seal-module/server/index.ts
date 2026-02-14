import { defineServerModule, SEAL_SERVICE } from '@product/core';
import { SealServerModule } from './seal.module';

export default defineServerModule({
  name: 'seal',
  module: SealServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [SEAL_SERVICE],
  dependencies: [],
});

export { SealServerModule } from './seal.module';
export { SealService } from './services/seal.service';
