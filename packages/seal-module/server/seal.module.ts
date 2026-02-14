import { Module } from '@nestjs/common';
import { SEAL_SERVICE } from '@product/core';
import { SealService } from './services/seal.service';
import { SealController } from './controllers/seal.controller';

@Module({
  controllers: [SealController],
  providers: [SealService, { provide: SEAL_SERVICE, useExisting: SealService }],
  exports: [SealService, SEAL_SERVICE],
})
export class SealServerModule {}
