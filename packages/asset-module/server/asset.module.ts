import { Module } from '@nestjs/common';
import { ASSET_SERVICE } from '@product/core';
import { AssetService } from './services/asset.service';
import { AssetController } from './controllers/asset.controller';

@Module({
  controllers: [AssetController],
  providers: [AssetService, { provide: ASSET_SERVICE, useExisting: AssetService }],
  exports: [AssetService, ASSET_SERVICE],
})
export class AssetServerModule {}
