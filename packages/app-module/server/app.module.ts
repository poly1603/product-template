import { Module } from '@nestjs/common';
import { AppConfigService } from './app-config.service';
import { AdminAppController, PublicAppController } from './app-config.controller';

@Module({
  controllers: [AdminAppController, PublicAppController],
  providers: [AppConfigService],
  exports: [AppConfigService],
})
export class AppServerModule {}
