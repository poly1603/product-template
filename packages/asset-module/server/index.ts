import { defineServerModule, ASSET_SERVICE } from '@product/core';
import { AssetServerModule } from './asset.module';

export default defineServerModule({
  name: 'asset',
  module: AssetServerModule,
  prismaSchema: '../prisma/schema.prisma',
  provides: [ASSET_SERVICE],
  dependencies: [],
});

export { AssetServerModule } from './asset.module';
export { AssetService } from './services/asset.service';
