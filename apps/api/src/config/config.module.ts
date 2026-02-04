import { Module } from '@nestjs/common';
import { ConfigService } from './config.service';
import { AdminConfigController, PublicConfigController } from './config.controller';

@Module({
  controllers: [AdminConfigController, PublicConfigController],
  providers: [ConfigService],
  exports: [ConfigService]
})
export class ConfigModule {}
