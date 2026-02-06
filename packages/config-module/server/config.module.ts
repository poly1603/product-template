import { Module } from '@nestjs/common';
import { CONFIG_SERVICE } from '@product/core';
import { ConfigService } from './config.service';
import { AdminConfigController, PublicConfigController } from './config.controller';

@Module({
  controllers: [AdminConfigController, PublicConfigController],
  providers: [
    ConfigService,
    { provide: CONFIG_SERVICE, useExisting: ConfigService },
  ],
  exports: [ConfigService, CONFIG_SERVICE],
})
export class ConfigServerModule {}
